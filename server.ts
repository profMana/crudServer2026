import http from "http";
import fs from "fs";
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { models } from "./models";
import { CustomError } from "./models"; // not used


//****************************************************************************//
// 1) Configurazioni
//****************************************************************************//

// se le configurazione è già stata fatta da models, questa riga NON FA NULLA
dotenv.config({ path: ".env" });
const PORT = parseInt(process.env.PORT!)
const app = express();
let paginaErrore: string = "";


//****************************************************************************//
// 2) Middleware
//****************************************************************************//

// a. Request log
app.use("/", (req: any, res: any, next: any) => {
    console.log(`-----> ${req.method}: ${req.originalUrl}`);
    next();
});

// b. Gestione delle risorse statiche
app.use("/", express.static("./static"));


// c parsing dei parametri POST (JSON e URL Encoded)
app.use("/", express.json({"limit":"50mb"})) // img base64
app.use("/", express.urlencoded({"limit":"50mb", "extended": true }))


// d parsing dei parametri GET 
// app.use("/", queryParser()); non parsifica gli oggetti
// app.use("/", queryParserJSON()); fa il parsing di tutto e quindi
// va in errore sulle stringhe semplici
app.use("/", (req, res, next) => {
    if (req["query"]) { 
        const parsedQuery: any = {};
        // Non si possono modificare le chiavi di req["query"]  
        for (const key in req["query"]) {  
            let value = req["query"][key]
            try{
            parsedQuery[key] = JSON.parse(req["query"][key] as unknown as string)
            }
            catch(err){
                 parsedQuery[key] = value;
            }
        }
        // Nemmeno si può riassegnare l'intero req.query
		// quindi si potrebbe definire una nuova chiave dentro req.
        //(req as any)["parsedQuery"] = parsedQuery
                         // oppure
        // 2. TRUCCO DEFINITIVO AI: Distruggiamo il 'getter' nativo di Express 
        // e lo rimpiazziamo con il nostro oggetto parsitificato.
        Object.defineProperty(req, 'query', {
            value: parsedQuery,
            writable: true,      // Permette modifiche future se necessario
            enumerable: true,    // Lo rende visibile nei cicli e nei log
            configurable: true   // Permette di sovrascriverlo di nuovo
        });
    }
    next()
}) 

// e log dei parametri
app.use("/", (req, res, next) => {
    if (req.query && Object.keys(req.query).length > 0) {
        console.log(`      Param Query: ${JSON.stringify(req.query)}`)
    }	
    if (req.body && Object.keys(req.body).length > 0) {
	  console.log("        Param BODY: " + JSON.stringify(req.body))
    }
    next();
});


// f - CORS Policy
const corsOptions = {
    origin: function(origin:any, callback:any) {
          return callback(null, true);
    },
    credentials: true
};
app.use("/", cors(corsOptions));


//****************************************************************************//
// 3) Dispatching
//****************************************************************************//
app.get("/api/getCollections", async function(req, res){
    try{
       const data = await models.getCollections()
       res.send(data)
    }
    catch (err){
        res.status(500).send(`Errore lettura collezioni: ${err}`)         
    }
})

// 1 inviaRichiesta("GET", "/unicorns", {filters})
app.get("/api/:collection", async (req, res, next) => {
    let collectionName = req["params"].collection;
    let filters = req["query"];
    try{
       const data = await models.getData(collectionName, filters) 
       res.send(data)
    }
    catch (err){
        res.status(500).send(`Errore esecuzione getData: ${err}`)         
    }
    
})

// 2 inviaRichiesta("GET", "/unicorns/id"})
app.get("/api/:collection/:id", async (req, res, next) => {
    let collectionName = req["params"].collection;
	let idValue = req["params"].id
    try{
       const data = await models.getDataById(collectionName, idValue) 
       res.send(data)
    }
    catch (err:any){
        res.status(err.status || 500)
           .send(`Errore esecuzione getDataById: ${err}`)         
    }
});

// 3 inviaRichiesta("POST", "/unicorns" {newDocument})
app.post("/api/:collection", async (req, res, next) => {
    let collectionName = req["params"].collection;
    let newDocument = req["body"];
 


    try{
       const result = await models.insertData(collectionName, newDocument) 
       res.send(result)
    }
    catch (err){
        res.status(500).send(`Errore esecuzione insertData: ${err}`)         
    }
   
});


// inviaRichiesta("DELETE", "/unicorns/id")
app.delete("/api/:collection/:id", async (req, res, next) => {
    let collectionName = req["params"].collection;
	let idValue = req["params"].id
    try{
       const result = await models.deleteDataById(collectionName, idValue) 
       res.send(result)
    }
    catch (err:any){
        res.status(err.status || 500)
           .send(`Errore esecuzione deleteDataById: ${err}`)         
    }
});


// inviaRichiesta("DELETE", "/unicorns", {filter})
app.delete("/api/:collection/", async (req, res, next) => {
    let collectionName = req["params"].collection;
    let filter = req["query"];
    try{
       const result = await models.deleteData(collectionName, filter) 
       res.send(result)
    }
    catch (err){
        res.status(500).send(`Errore esecuzione deleteData: ${err}`)         
    }
});


// inviaRichiesta("PATCH", "/unicorns/id", {fields})
app.patch("/api/:collection/:id",  async (req, res, next) => {
	let collectionName = req["params"].collection;
    let idValue = req["params"].id
    let fields = req["body"];
    try{
       const result = await models.patchDataById(collectionName, idValue, fields) 
       res.send(result)
    }
    catch (err:any){  // CustomError non è ammesso !!
        res.status(err.status || 500).send(`Errore esecuzione patchDataById: ${err}`)         
    }
});


// con PUT il client ha un controllo totale
// inviaRichiesta("PUT", "/unicorns/id", {action})
app.put("/api/:collection/:id",  async (req, res, next) => {
	let collectionName = req["params"].collection;
    let idValue = req["params"].id
    let action = req["body"];
    try{
       const result = await models.updateDataById(collectionName, idValue, action) 
       res.send(result)
    }
    catch (err:any){
        res.status(err.status || 500)
           .send(`Errore esecuzione updateDataById: ${err}`)         
    }
});


// inviaRichiesta("PUT", "/unicorns/", {"filter":{filters}, "action":{mongoActions} })
app.put("/api/:collection", async (req, res, next) => {
    let collectionName = req["params"].collection;
    let filter = req["body"].filter;
    let action = req["body"].action;
    try{
       const result = await models.updateData(collectionName, filter, action) 
       res.send(result)
    }
    catch (err){
        res.status(500).send(`Errore esecuzione updateData: ${err}`)         
    }
});


//****************************************************************************//
//  4) Default route e gestione degli errori
//****************************************************************************//

app.use(function(req, res){
    res.status(404)
	if (req.originalUrl.startsWith("/api/")) {
       res.send("Risorsa " + req.originalUrl + " non disponibile");
    } 
    // se è una richiesta html
    else if (req.accepts("html")) {
        res.send(paginaErrore);
    } 
	// se invece è una immagine restituisco solo il codice di errore
    else {
		res.send()  // con body vuoto
    }
});

// gestione degli errori
 app.use((err:any, req:Request, res:Response, next:NextFunction) => {
    const status = err.status || 500;
    if (status >= 500)
        // scrivo sulla console di errore
        console.error("****** CRITICAL SERVER ERROR: *******\n", err.stack);
    else
        console.error("****** WARNING: *******\n", err.message);
    res.status(status).send(err.message)
 });


//****************************************************************************//
//  5) Creazione ed Avvio del Server
//****************************************************************************//
let server = http.createServer(app);

async function startServer() {
	fs.readFile("./static/error.html", function(err, data) {
		if (!err)
			paginaErrore = data.toString();
		else
			paginaErrore = "<h1>Risorsa non trovata</h1>"
	});	
	
    try{
        server.listen(PORT, () => {
            console.log("Server in ascolto sulla porta " + PORT);
        })
    }
    catch (error) {
        console.error("Impossibile avviare il server", error)
        process.exit(1);
    }  
}

startServer()