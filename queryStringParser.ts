
/* EXPRESS versione 5.x NON CONSENTE DI MODIFICARE REQ["QUERY"] 
   E NEMMENO IL CONTENUTO DELLE SINGOLE CHIAVI 
   per cui creiamo una nuova chiave parsedQuery              */
   
   
function parseQueryString(req:any, res:any, next:any) {
    req["parsedQuery"] = {}
    if (req["query"] && typeof req["query"] == 'object' ) {
	    for (const key in req["query"]) {
		  let value = req["query"][key];	
		  req["parsedQuery"][key] = parseValue(value);	
	  }
	}
    next();
}


function parseValue(val:string) {
  if (val === 'true') return true;
  if (val === 'false') return false;

  // Number() non accetta caratteri alfanumerici nel qual caso restituisce NaN
  const num = Number(val);
  // (typeof num == "number") // NOK: NaN è un numero non valido => SEMPRE VERO
  if (!isNaN(num)) return num;

  if (typeof val === 'string' && (val.startsWith('{') || val.startsWith('['))) {
    try {
      return JSON.parse(val);
    } 
	catch (e) {
      // se non è JSON valido, restituisce la stringa originale
      return val;
    }
  }

  return val;
}

export default parseQueryString;



/* *********************************  

import queryStringParser from "./queryStringParser";
import cors from "cors";


// 4. Parsing dei parameri GET
// deve essere fatto prima del log
app.use("/", queryStringParser);


// 6 - CORS Policy
const corsOptions = {
    origin: function(origin, callback) {
          return callback(null, true);
    },
    credentials: true
};
app.use("/", cors(corsOptions));


// FILTRO DI TEST
let filter = { weight:600, loves:["carrot","papaya"], vampires:{$gt:60}} // Horny
let filter = { weight:704, loves:["grape","watermelon"], vampires:{$gt:60}}//Dunx
*/
