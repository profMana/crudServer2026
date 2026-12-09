
/* NON E' CONSENTITO MODIFICARE REQ["QUERY"] CHE E' IN SOLA LETTURA,
   PERO' E' POSSIBILE MODIFICARE SIGOLARMENTE IL CONTENUTO DELLE SUE CHIAVI ! */
   
function parseQueryString(req, res, next) {
    req["parsedQuery"] = {}
    if (req["query"] && typeof req["query"] == 'object' ) {
	    for (const key in req["query"]) {
		  let value = req["query"][key];	
		  req["parsedQuery"][key] = parseValue(value);	
	  }
	}
    next();
}


function parseValue(val) {
  if (val === 'true') return true;
  if (val === 'false') return false;

  // Number() non accetta caratteri alfanumerici nel qual caso restituisce NaN
  const num = Number(val);
  // (typeof num == "number") // NO : NaN è un numero (non valido) => SEMPRE VERO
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


