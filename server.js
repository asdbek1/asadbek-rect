const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "ChangeThisAdminPassword!";
const SESSION_SECRET = process.env.SESSION_SECRET || "development-secret-change-me";
const DB_FILE = path.join(__dirname, "data", "world.json");

function loadDB() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
  catch { return { users: {}, structures: [], transactions: [], bans: [], notice: "Xush kelibsiz, omon qoluvchi!", shop: [
    {id:"axe", name:"Bolta", price:35, description:"Yog‘och yig‘ish uchun asbob"},
    {id:"canteen", name:"Suv idishi", price:20, description:"Suv zaxirasini to‘ldirish"},
    {id:"jacket", name:"Sayohatchi kurtkasi", price:80, description:"Issiq kiyim"},
    {id:"woodpack", name:"Yog‘och to‘plami", price:15, description:"5 dona yog‘och"}
  ]}; }
}
let db = loadDB();
function saveDB(){ fs.mkdirSync(path.dirname(DB_FILE), {recursive:true}); fs.writeFileSync(DB_FILE, JSON.stringify(db,null,2)); }
const sessions = new session.MemoryStore();
const sessionMiddleware = session({secret:SESSION_SECRET, resave:false, saveUninitialized:false, store:sessions, cookie:{httpOnly:true,sameSite:"lax"}});
app.use(express.json({limit:"32kb"}));
app.use(sessionMiddleware);
app.use(express.static(path.join(__dirname,"public")));
io.engine.use(sessionMiddleware);

const clean = (v,n=24)=>String(v||"").replace(/[<>]/g,"").trim().slice(0,n);
function publicUser(u){return {username:u.username, coins:u.coins, inventory:u.inventory, stats:u.stats, level:u.level, xp:u.xp};}
function current(req){return req.session.user ? db.users[req.session.user] : null;}
function auth(req,res,next){const u=current(req);if(!u)return res.status(401).json({error:"Avval tizimga kiring"});req.user=u;next();}
function admin(req,res,next){if(!req.session.admin)return res.status(403).json({error:"Admin ruxsati kerak"});next();}
app.get("/api/status",(req,res)=>res.json({online:io.engine.clientsCount,notice:db.notice}));
app.post("/api/register",async(req,res)=>{
 const username=clean(req.body.username,18).toLowerCase(), password=String(req.body.password||"");
 if(!/^[a-z0-9_]{3,18}$/.test(username)||password.length<6)return res.status(400).json({error:"Login 3–18 belgi, parol kamida 6 belgi bo‘lsin."});
 if(db.users[username])return res.status(409).json({error:"Bu login band."});
 db.users[username]={username,password:await bcrypt.hash(password,10),coins:100,inventory:{wood:0,stone:0,food:2,water:2,axe:0,canteen:0,jacket:0},stats:{health:100,hunger:100,thirst:100,stamina:100},level:1,xp:0};
 saveDB();req.session.user=username;res.json({user:publicUser(db.users[username])});
});
app.post("/api/login",async(req,res)=>{
 const username=clean(req.body.username,18).toLowerCase(),u=db.users[username];
 if(!u||!(await bcrypt.compare(String(req.body.password||""),u.password)))return res.status(401).json({error:"Login yoki parol noto‘g‘ri."});
 if(db.bans.includes(username))return res.status(403).json({error:"Hisobingiz bloklangan."});
 req.session.user=username;res.json({user:publicUser(u)});
});
app.post("/api/logout",(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get("/api/me",auth,(req,res)=>res.json({user:publicUser(req.user)}));
app.get("/api/shop",auth,(req,res)=>res.json({items:db.shop}));
app.post("/api/buy",auth,(req,res)=>{
 const item=db.shop.find(x=>x.id===clean(req.body.id,30));if(!item)return res.status(404).json({error:"Mahsulot topilmadi."});
 if(req.user.coins<item.price)return res.status(400).json({error:"Mablag‘ yetarli emas."});
 req.user.coins-=item.price;
 if(item.id==="woodpack")req.user.inventory.wood+=5;else req.user.inventory[item.id]=(req.user.inventory[item.id]||0)+1;
 db.transactions.push({user:req.user.username,type:"buy",item:item.name,amount:item.price,at:Date.now()});saveDB();res.json({user:publicUser(req.user)});
});
app.post("/api/action",auth,(req,res)=>{
 const type=clean(req.body.type,20), inv=req.user.inventory, stats=req.user.stats;
 if(type==="gather"){const what=clean(req.body.resource,12);if(!["wood","stone","food","water"].includes(what))return res.status(400).json({error:"Resurs noto‘g‘ri."});inv[what]=(inv[what]||0)+1;req.user.xp+=2;req.user.coins+=2;}
 else if(type==="eat"){if(!inv.food)return res.status(400).json({error:"Ovqat yo‘q."});inv.food--;stats.hunger=Math.min(100,stats.hunger+25);}
 else if(type==="drink"){if(!inv.water)return res.status(400).json({error:"Suv yo‘q."});inv.water--;stats.thirst=Math.min(100,stats.thirst+30);}
 else if(type==="build"){if(inv.wood<5)return res.status(400).json({error:"Boshpana uchun 5 yog‘och kerak."});inv.wood-=5;}
 else return res.status(400).json({error:"Noma’lum amal."});
 req.user.level=1+Math.floor(req.user.xp/100);saveDB();res.json({user:publicUser(req.user)});
});
app.post("/api/structure",auth,(req,res)=>{
 const s={id:Math.random().toString(36).slice(2),owner:req.user.username,x:Math.max(-90,Math.min(90,Number(req.body.x)||0)),z:Math.max(-90,Math.min(90,Number(req.body.z)||0)),type:"shelter"};
 db.structures.push(s);saveDB();io.emit("world:structure",s);res.json(s);
});
app.get("/api/world",auth,(req,res)=>res.json({structures:db.structures,notice:db.notice}));
app.post("/api/admin/login",(req,res)=>{
 if(String(req.body.password||"")!==ADMIN_PASSWORD)return res.status(401).json({error:"Admin paroli noto‘g‘ri."});
 req.session.admin=true;res.json({ok:true});
});
app.get("/api/admin/data",admin,(req,res)=>res.json({players:Object.values(db.users).map(u=>({username:u.username,coins:u.coins,level:u.level})),shop:db.shop,transactions:db.transactions.slice(-50),bans:db.bans,online:io.engine.clientsCount}));
app.post("/api/admin/action",admin,(req,res)=>{
 const type=clean(req.body.type,20),name=clean(req.body.username,18).toLowerCase();
 if(type==="notice"){db.notice=clean(req.body.text,140);io.emit("world:notice",db.notice);}
 else if(type==="kick"){for(const [id,s] of io.sockets.sockets)if(s.data.username===name)s.disconnect(true);}
 else if(type==="ban"){if(db.users[name]&&!db.bans.includes(name))db.bans.push(name);for(const [id,s] of io.sockets.sockets)if(s.data.username===name)s.disconnect(true);}
 else if(type==="unban"){db.bans=db.bans.filter(x=>x!==name);}
 else if(type==="coins"){const amount=Math.max(-100000,Math.min(100000,Number(req.body.amount)||0));if(!db.users[name])return res.status(404).json({error:"O‘yinchi topilmadi."});db.users[name].coins=Math.max(0,db.users[name].coins+amount);db.transactions.push({user:name,type:"admin_adjustment",amount,at:Date.now()});}
 else if(type==="price"){const item=db.shop.find(x=>x.id===clean(req.body.id,30));if(!item)return res.status(404).json({error:"Mahsulot topilmadi."});item.price=Math.max(1,Math.min(99999,Number(req.body.price)||1));}
 else return res.status(400).json({error:"Amal noma’lum."});
 saveDB();res.json({ok:true});
});
io.on("connection",socket=>{
 const sess=socket.request.session;
 if(sess&&sess.user&&!db.bans.includes(sess.user)){socket.data.username=sess.user;socket.emit("world:hello",{username:sess.user});}
 socket.on("player:move",p=>{if(!socket.data.username)return;socket.broadcast.emit("player:moved",{username:socket.data.username,x:Math.max(-90,Math.min(90,Number(p.x)||0)),z:Math.max(-90,Math.min(90,Number(p.z)||0))});});
 socket.on("chat:send",raw=>{if(!socket.data.username)return;const message=clean(raw,120);if(message)io.emit("chat:message",{username:socket.data.username,message,at:Date.now()});});
});
server.listen(PORT,()=>console.log(`REAL SURVIVAL WORLD: http://localhost:${PORT}`));
