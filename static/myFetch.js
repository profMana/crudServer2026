"use strict";
const _URL =  "/api/"

async function inviaRichiesta(method, url="", params={}) {
	if(url.startsWith("/"))  url = url.substring(1);
	method = method.toUpperCase()	
	
	let options = {
		"method": method,
		"headers":{},
		"mode": "cors",                  // default
		"cache": "no-cache",             // default
		"credentials": "same-origin",    // default
		"redirect": "follow",            // default
		"referrerPolicy": "no-referrer", // default no-referrer-when-downgrade
		// il timeout di default è di diversi minuti
    }
	
	if(method=="GET" || method=="DELETE") {
		// Nelle richieste prive di BODY meglio non inserire il Content-Type
		// options.headers["Content-Type"]="application/x-www-form-urlencoded"
		const queryParams = new URLSearchParams();
		
		for (let key in params) {
			let value = params[key];
			// Gestione degli oggetti nidificati 
			if (value){
				if(typeof value === "object") 
					// Notare che i parametri di tipo object vengono serializzati
					queryParams.append(key, JSON.stringify(value));
				else 
					queryParams.append(key, value);
			}
		}
		if(url.includes("?"))			
			url += "&"
		else 
			url += "?"
		url += queryParams.toString()
	}
	else {
		if(params instanceof FormData){   
			// In caso di formData occorre OMETTERE il Content-Type !
			// options.headers["Content-Type"]="multipart/form-data;" 
			options["body"]=params     // Accept FormData, File, Blob			
		}
		else{			
			options["body"] = JSON.stringify(params)
			options.headers["Content-Type"]="application/json";  
		}
	}
		
    try {
        const response = await fetch(_URL + url, options)
		
        // Leggo il body come semplice testo.
		// Questa istruzione è asincrona ma non può fallire
		// Se  ok text contiene i dati
		// Se nok text contiene il messaggio di errore
        const text = await response.text()

        // Se lo status HTTP non è ok
        if (!response.ok) {
            return {
                ok: false,
                status: response.status,
                err:  text  // messaggio di errore effettivo inviato dal server
            }
        }
		
		// Se il body è vuoto
		if (!text) {
            return {
                ok: true,
                status: response.status,
                data: {}
            }
        }

        // Provo a fare il parse JSON 
		try {
			let data = JSON.parse(text)
			return {
				ok: true,
				status: response.status,
				data : data
			}
		} 
		catch (err) {
			return {
				ok: false,
				status: 502,
				err: "Response contains invalid JSON"
			}
		}
    } 
	catch (err) {
        return {
            ok: false,
            status:0,
            err: "Connection refused or server timeout"
        }
    }
}