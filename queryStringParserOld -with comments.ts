
function parseQueryString(req, res, next) {
  req.query = parse(req.query);
  next();
}


function parse(obj) {
  if (typeof obj !== 'object' || obj === null) return obj;

  /* Nel caso in cui passo direttamente un array invece di un json,
     allora applico parse a ciascun elemento interno del'Array. 
     Nel nostro caso non dovrebbe servire
  if (Array.isArray(obj)) {
    return obj.map(parse);
  }
  */

  const result = {};
  for (const key in obj) {
    //if (!obj.hasOwnProperty(key)) continue;

    let value = obj[key];

    /* Se l'Array è pssato direttamente nella queryString 
	   (opt degli appunti express pag 8), 
	   i valori interni vengono tutti trasformati in stringa,
	   e quindi devono poi essere riparsificati dal server.
	   Notare che, a differenza dei vettori assati come terzo parametro,
	   in questo caso il value è GIA' un Array, quindi NON deve
	   essere preventivamente parsificato, ma devono essere parsificati
	   SOLO i valori interni !!!
	*/
    
	if (Array.isArray(value)) {
      result[key] = value.map(parseValue);
    } 
	else {
      result[key] = parseValue(value);
    }
	
	result[key] = parseValue(value);	
  }

  return result;
}

// Funzione per convertire singolo valore
function parseValue(val) {
  if (val === 'true') return true;
  if (val === 'false') return false;

  // Number() non accetta caratteri alfanumerici nel qual caso restituisce NaN
  const num = Number(val);
  if (!isNaN(num)) return num;

  // prova a parsare JSON (oggetti o array)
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
