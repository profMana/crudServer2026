// LANCIO: tsx server.ts
import http from "http";
import fs from "fs";
import { MongoClient, ObjectId } from "mongodb";
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import queryStringParser from "./queryStringParser";

// config
dotenv.config({ path: ".env" });
const DBNAME = process.env.DBNAME
const PORT = parseInt(process.env.PORT)
const connectionString:string = process.env.connectionStringAtlas;
const app = express();

// Creazione e avvio del server
let paginaErrore;
const server = http.createServer(app);
server.listen(PORT, () => {
    init();
    console.log(`Il Server è in ascolto sulla porta ${PORT}`);
});
function init() {
    fs.readFile("./static/error.html", function (err, data) {
        if (err) {
            paginaErrore = `<h1>Risorsa non trovata</h1>`;
        }
        else {
            paginaErrore = data.toString();
        }
    });
}


//****************************************************************************//
// Routes middleware
//****************************************************************************//

// 1. Request log
app.use("/", (req: any, res: any, next: any) => {
    console.log(`-----> ${req.method}: ${req.originalUrl}`);
    next();
});


// 2. Gestione delle risorse statiche
app.use("/", express.static("./static"));


// 3. Lettura dei parametri POST 
app.use("/", express.json({ "limit": "50mb" }));
app.use("/", express.urlencoded({ "limit": "50mb", "extended": true }));


// 4. Parsing dei parameri GET
// I parametri GET possono essere passati con qualunque metodo,
// per cui questo parsing va eseguito SEMPRE
app.use("/", queryStringParser);


// 5. Log dei parametri 
app.use("/", (req: any, res: any, next: any) => {
    if (req["query"] && Object.keys(req["query"]).length > 0) {
        console.log(`       ${JSON.stringify(req["query"])}`);
    }
    if (req["body"] && Object.keys(req["body"]).length > 0) {
        console.log(`       ${JSON.stringify(req["body"])}`);
    }
    next();
});


// 6 - CORS Policy
const corsOptions = {
    origin: function(origin, callback) {
          return callback(null, true);
    },
    credentials: true
};
app.use("/", cors(corsOptions));


//****************************************************************************//
// Routes finali di risposta al client
//****************************************************************************//
app.get("/api/getCollections", async (req, res, next) => {
    const client = new MongoClient(connectionString);
    await client.connect().catch(function(err) {
        res.status(503).send("Errore di connessione al DBMS");
        return;
    });
    let db = client.db(DBNAME)
    let cmd = db.listCollections().toArray();
    cmd.catch((err) => res.status(500).send(`Errore lettura collezioni: ${err}`))
    cmd.then((data) => res.send(data));
    cmd.finally(() => client.close());
});

// inviaRichiesta("GET", "/unicorns", {filters})
app.get("/api/:collection", async (req, res, next) => {
    let selectedCollection = req["params"].collection;
    let filters = req["parsedQuery"];
    const client = new MongoClient(connectionString);
    await client.connect().catch(function(err) {
        res.status(503).send("Errore di connessione al DBMS");
        return;
    });
    let collection = client.db(DBNAME).collection(selectedCollection);
    let cmd = collection.find(filters).toArray();
    cmd.then((data) => res.send(data));
    cmd.catch((err) => res.status(500).send(`Errore esecuzione Query: ${err}`));
    cmd.finally(() => client.close());
});

// inviaRichiesta("GET", "/unicorns/id"})
app.get("/api/:collection/:id", async (req, res, next) => {
    let selectedCollection = req["params"].collection;
	let id = req["params"].id
    let objId = new ObjectId(id)
    /*
	if(ObjectId.isValid(id)) 
		objId = new ObjectId(id)
	else
		objId = id as unknown as ObjectId;	   
    */
    const client = new MongoClient(connectionString);
    await client.connect();
    let collection = client.db(DBNAME).collection(selectedCollection);
    let cmd = collection.findOne({ "_id":objId });
    cmd.then((data) => res.send(data));
    cmd.catch((err) => res.status(500).send(`Errore esecuzione query: ${err}`));
    cmd.finally(() => client.close());
});

// inviaRichiesta("POST", "/unicorns" {newRecord})
app.post("/api/:collection", async (req, res, next) => {
    let selectedCollection = req["params"].collection;
    let newRecord = req["body"];
    const client = new MongoClient(connectionString);
    await client.connect();
    let collection = client.db(DBNAME).collection(selectedCollection);
    let cmd = collection.insertOne(newRecord);
    cmd.then((data) => res.send(data));
    cmd.catch((err) => res.status(500).send(`Errore esecuzione query: ${err}`));
    cmd.finally(() => client.close());
});

// inviaRichiesta("DELETE", "/unicorns/id")
app.delete("/api/:collection/:id", async (req, res, next) => {
    let selectedCollection = req["params"].collection;
	let id = req["params"].id
    let objId = new ObjectId(id)
	/*
    if(ObjectId.isValid(id)) 
		objId = new ObjectId(id)
	else
		objId = id as unknown as ObjectId;	
    */    	
    const client = new MongoClient(connectionString);
    await client.connect();
    let collection = client.db(DBNAME).collection(selectedCollection);
    let cmd = collection.deleteOne({"_id" : objId});
    cmd.then((data) => res.send(data));
    cmd.catch((err) => res.status(500).send(`Errore esecuzione query: ${err}`));
    cmd.finally(() => client.close());
});

// inviaRichiesta("DELETE", "/unicorns", {filter})
app.delete("/api/:collection/", async (req, res, next) => {
    let selectedCollection = req["params"].collection;
    let filters = req["parsedQuery"];
    const client = new MongoClient(connectionString);
    await client.connect();
    let collection = client.db(DBNAME).collection(selectedCollection);
    let cmd = collection.deleteMany(filters);
    cmd.then((data) => res.send(data));
    cmd.catch((err) => res.status(500).send(`Errore esecuzione query: ${err}`));
    cmd.finally(() => client.close());
});

// inviaRichiesta("PATCH", "/unicorns/id", {fieldsToUpdate})
app.patch("/api/:collection/:id", async (req, res, next) => {
	let selectedCollection = req["params"].collection;
    let id = req["params"].id
    let action = {"$set": req["body"]};
    let objId= new ObjectId(id)
    /*
	if(ObjectId.isValid(id))  
		objId = new ObjectId(id)
	else
		objId = id as unknown as ObjectId;	
    */  
    const client = new MongoClient(connectionString);
    await client.connect();
    let collection = client.db(DBNAME).collection(selectedCollection);
    let cmd = collection.updateOne({"_id" : objId}, action);
    cmd.then((data) => res.send(data));
    cmd.catch((err) => res.status(500).send(`Errore esecuzione query: ${err}`));
    cmd.finally(() => client.close());
});

// inviaRichiesta("PUT", "/unicorns/id", {mongoActions})
app.put("/api/:collection/:id", async (req, res, next) => {
    let selectedCollection = req["params"].collection;
    let id = req["params"].id
	let action = req["body"]  
    let objId = new ObjectId(id)
    const client = new MongoClient(connectionString);
    await client.connect();
    let collection = client.db(DBNAME).collection(selectedCollection);
    let cmd = collection.updateOne({"_id":objId}, action);
    cmd.then((data) => res.send(data));
    cmd.catch((err) => res.status(500).send(`Errore esecuzione query: ${err}`));
    cmd.finally(() => client.close());
});

// inviaRichiesta("PUT", "/unicorns/", {"filter":{filters}, "action":{mongoActions} })
app.put("/api/:collection", async (req, res, next) => {
    let selectedCollection = req["params"].collection;
    let action = req["body"].action;
	let filter = req["body"].filter;
    const client = new MongoClient(connectionString);
    await client.connect();
    let collection = client.db(DBNAME).collection(selectedCollection);
    let cmd = collection.updateMany(filter, action);
    cmd.then((data) => res.send(data));
    cmd.catch((err) => res.status(500).send(`Errore esecuzione query: ${err}`));
    cmd.finally(() => client.close());
});



//****************************************************************************//
//  Default route e gestione degli errori
//****************************************************************************//

app.use("/", (req, res, next) => {
    res.status(404);
    if (req.originalUrl.startsWith("/api/")) {
        res.send(`Api non disponibile`);
    }
    else {
        res.send(paginaErrore);
    }
});

app.use("/", (err, req, res, next) => {
    console.log("************* SERVER ERROR ***************\n", err.stack);
    res.status(500).send(err.message);
});