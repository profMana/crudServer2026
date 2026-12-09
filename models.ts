import dotenv from "dotenv";
import { MongoClient, Db, ObjectId } from "mongodb";

// config
dotenv.config({ path: ".env" });
const DBNAME = process.env.DBNAME
const connectionString:string = process.env.connectionStringLocal!;


export interface CustomError extends Error {
    status: number; 
}


/* NB :    Il MODEL genera gli errori, 
   che verranno invece gestiti dal dispatcher con un TRY CATH */

class Models  {
    //	Il punto interrogativo consente l’utilizzo di undefined in lettura
    //	| undefined consente l’utilizzo in scrittura
    private client? : MongoClient | undefined 
   
    private async  openConnection() {
        if (!this.client) { 
            console.log("connectionString: ", connectionString)
            this.client = new MongoClient(connectionString); 
            try {
                await this.client.connect(); 
                console.log("Connessione al DB eseguita con successo."); 
            }
            catch (err) {
                // Rimetto client ad undefined in modo che la prossima volta 
                // ritprovi a connettersi
                this.client = undefined; 
                // Rigenero l'errore
                this.emitError(503, "Errore di connessione al database: " + err)
            }
        }
    }

    private async getDB(): Promise<Db> {
        // Se non è connesso, si connette AUTOMATICAMENTE,
        // ma SOLO se non è connesso (quindi una volta sola per sempre)
        await this.openConnection();
        return this.client!.db(DBNAME)
    }

    public async closeConnection() {
		if (this.client) {
			await this.client.close();
			this.client = undefined
		}
	}

    private emitError(status:number, msg:string){
        // L'oggetto ERROR non ha il campo status
        const err = new Error(msg) as CustomError
        err.status = status; 
        throw err;
    }

    private getObjId (id:string) :  ObjectId | string{
        // controllo se è una stringa valida lunga 24 chr esadec
        return ObjectId.isValid(id) ? new ObjectId(id) : id;
    }






    /* *************  client methods *************** */

    async getCollections (){
        const db = await this.getDB() 
        // se non ci sono collezioni restituisce array vuoto.  No error
        return await db.listCollections().toArray(); 
    }

    // 1
	async getData (collectionName:string, filters:any){  
        const db = await this.getDB() 
		const collection = db.collection(collectionName);
	    // se non ci sono dati restituisce array vuoto.  No error
        return await collection.find(filters).toArray();
    }
  
    // 2  Nelle API REST standard, qualunque operazione che agisce 
    //    su un id inesistente dovrebbe produrre errore 404
    async getDataById(collectionName:string, idValue :string) {
        const db = await this.getDB() 
        const collection = db.collection(collectionName);
        const id:any = this.getObjId(idValue)
        // any disabilita il controllo del tipo !!
        const data = await collection.findOne({ "_id":id as any});
        if (!data) 
            this.emitError(404, "Documento non trovato")
        else 
            return data   
    }


    // 3
	async insertData(collectionName: string, document: any) {
        const db = await this.getDB() 
        const collection = db.collection(collectionName);
        const result = await collection.insertOne(document);   
        if(!result.acknowledged)
            this.emitError(500, "Inserimento non riuscito")
        else 
            return result				
    }

    // 4
	async deleteData(collectionName: string, filter: any) {
        const db = await this.getDB() 
        const collection = db.collection(collectionName);
		// non agisce su id, quindi non genero errore
        return await collection.deleteMany(filter);       
    }

	// 5
    async deleteDataById(collectionName: string, idValue :string) {
        const db = await this.getDB() 
        const collection = db.collection(collectionName);
        const id:any = this.getObjId(idValue)
        const result = await collection.deleteOne({ "_id":id as any}); 
        if (result.deletedCount === 0) 
            this.emitError(404, "Cancellazione non riuscita: documento inesiste")
        else 
            return result     
    }


	// 6
    async patchDataById(collectionName: string, idValue :string, fields:any) {
        const db = await this.getDB() 
        const collection = db.collection(collectionName);
        const id = this.getObjId(idValue)
        let action = {"$set": fields};
        const result = await collection.updateOne({"_id":id as any}, action); 

		// modifiedCount potrebbe essere 0 se i dati sono gli stessi già presenti
        if (result.matchedCount === 0) 
            this.emitError(404, "Aggiornamento non riuscito: documento inesiste")
        else 
            return result
    }    
    
	// 7
    async updateDataById(collectionName: string, idValue :string, action:any) {
        const db = await this.getDB() 
        const collection = db.collection(collectionName);
        const id = this.getObjId(idValue)
        const result = await collection.updateOne({"_id":id as any}, action); 
        if (result.matchedCount === 0) 
            this.emitError(404, "Aggiornamento non riuscito: documento inesiste")
        else 
            return result
    }

	// 8
    async updateData(collectionName: string, filter:any, action:any) {
        const db = await this.getDB() 
        const collection = db.collection(collectionName);
		// non agisce su id, quindi non genero errore
        return await collection.updateMany(filter, action);  
    }
	
// end class
}


const models = new Models();


// il log si vede solo lanciando tsx da terminale e non da vs_code
process.on("SIGINT", async () => {
    await models.closeConnection(); 
    console.log("Connessione al database terminata correttamente");
    process.exit(0);
});


export { models }
