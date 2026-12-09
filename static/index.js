"use strict"
const divFilters = document.querySelector(".card")
const table = document.getElementById("mainTable")
const thead = table.querySelector("thead")
const tbody = table.querySelector("tbody")
const divDettagli = document.getElementById("divDettagli")

let currentCollection = "";
divFilters.style.display="none"
btnAdd.disabled = true
btnUpdate.disabled = true

getCollections();

async function getCollections() {
	let httpR = await inviaRichiesta("GET", "getCollections");
	if(httpR.status==200) {
	    let collections = httpR.data
		if (collections.length == 0) {alert("NO DB"); return; }
	   	let label = divCollections.querySelector("label");
		for (let collection of collections){
			let clonedLabel = label.cloneNode(true) // clona anche i descendent
			divCollections.append(clonedLabel)
			clonedLabel.querySelector("span").textContent=collection.name
			clonedLabel.querySelector("input[type=radio]")
			.addEventListener("click", function() {
				currentCollection = collection.name;
				btnAdd.disabled = false
				btnUpdate.disabled = false
				getData();
			})
		}
		label.remove();
	}
	else  alert(httpR.status + " : " + httpR.err)		
}

async function getData(filters) {
	// se filters è null, provvede inviaRichiesta a convertirlo in JSON vuoto
	let httpR =await inviaRichiesta("GET", currentCollection, filters)
	if(httpR.status==200) {
		let strongs = divIntestazione.querySelectorAll("strong")
		strongs[0].textContent = currentCollection
		strongs[1].textContent = httpR.data.length
		
		tbody.innerHTML=""		
        let keys
		httpR.data.forEach(function(item, i){
			let tr = document.createElement("tr")
			tbody.append(tr)
		    // visualizzo le prime DUE chiavi dell'item corrente
			// Non è detti che tutti i record abbiano lo stesso formato
			let keys = Object.keys(item)
			if(i==0){ 
				thead.querySelectorAll("th")[0].textContent = keys[0]
				thead.querySelectorAll("th")[1].textContent = keys[1]
			}
				
			let td = document.createElement("td")
			tr.append(td)
			td.textContent = item[keys[0]]
			td.addEventListener("click", function() {
				getCurrent(item._id);
			});
			
			td = document.createElement("td")
			tr.append(td)
			td.textContent = item[keys[1]]
			td.addEventListener("click", function() {
				getCurrent(item._id);
			});					
			td = document.createElement("td")
			tr.append(td)
			
			// patch
			let div = document.createElement("div")
			td.append(div)
			div.addEventListener("click", function() {
				patchCurrent(item._id,)
			})
			
			// put
			div = document.createElement("div")
			td.append(div)
			div.addEventListener("click", function() {
				putCurrent(item._id)
			})
			
			// delete
			div = document.createElement("div")
			td.append(div)
			div.addEventListener("click", function() {
				deleteCurrent(item._id)
			})
		})	
		if(currentCollection == "unicorns")
			divFilters.style.display=""
		else
			divFilters.style.display="none"
		divDettagli.innerHTML=""
	}
	else alert(httpR.status + " : " + httpR.err)		
}


async function getCurrent(_id) {
	let httpR = await inviaRichiesta("GET", currentCollection + `/${_id}`)
	if(httpR.status==200) {
		divDettagli.innerHTML=""
		let current = httpR.data
		for(let key in current) {
			let strong = document.createElement("strong")
			divDettagli.append(strong)
			strong.textContent = key + " : "
			let span = document.createElement("span")
			divDettagli.append(span)
			span.textContent = JSON.stringify(current[key])
			divDettagli.append(document.createElement("br"))
		}
	}
}

btnFind.addEventListener("click", function()  {
	let filter = getFilters()  // gender e hair sono stringhe
    filter={weight:704, loves:["grape","watermelon"], vampires:{$gt:60}}//Dunx
	getData(filter)
})

function getFilters(){
	let hair = lstHair.value
	let gender = ""

	let chks = divFilters.querySelectorAll("input[type=checkbox]:checked")	
	if(chks.length == 1)
		gender = chks[0].value

	let filters = {};
	if(hair != "All")
		filters["hair"] = hair.toLowerCase();
	if(gender)
		filters["gender"] = gender.toLowerCase();
	return filters
}

btnAdd.addEventListener("click", function() {
	divDettagli.innerHTML=""
	let textArea = document.createElement("textArea")
	divDettagli.append(textArea)
	textArea.style.height = "100px"
	// In alternativa si potrebbe utilizzare il placeholder
	// Le virgolette sulle chiavi sono obbligatorie
	textArea.value = '{\n "name": "Pippo", \n "example": "modify this"\n}'
	add_TextArea_Buttons("POST")
});


// method può essere POST, PATCH o PUT
async function add_TextArea_Buttons(method,  _id = "") {
		let button = document.createElement("button")
		divDettagli.append(button)
		button.textContent = "invia"
		button.classList.add("btn", "btn-success", "btn-sm")
		button.style.margin="10px"

		button.addEventListener("click", async function() {
			let newRecord = divDettagli.querySelector("textArea").value
			try {  
				newRecord = JSON.parse(newRecord);   
			} 
			catch (error) {
				alert(`JSON non valido:\n${error}`); return;  
			}
			
			let resource = currentCollection
			if(_id)
				resource += "/" + _id
			let httpR = await inviaRichiesta(method, resource, newRecord)
			if(httpR.status==200) {
				console.log(httpR.data);
				alert("Operazione Eseguita correttamente")
				getData()
			}
			else
				alert(httpR.status + " : " + httpR.err)					
		})

		button = document.createElement("button")
		divDettagli.append(button)
		button.textContent = "annulla"
		button.classList.add("btn", "btn-secondary", "btn-sm")
		button.addEventListener("click", async function() {			
				divDettagli.innerHTML = ""	 
		})								
	}


async function deleteCurrent(_id) {
	if (confirm("vuoi veramente cancellare il record " + _id + "?")) {
		let httpR = await inviaRichiesta("DELETE",
									 currentCollection + "/" + _id)
		if(httpR.status==200) {
			console.log(httpR.data);
			alert("Record rimosso correttamente")
			getData()
		}
		else
			alert(httpR.status + " : " + httpR.err)					
	}
}	




btnDelete.addEventListener("click", async function(){
	let filters = getFilters()
	// filter = {weight:600, loves:["carrot","papaya"], vampires:{$gt:60}} //Horn
	if (confirm(`vuoi veramente cancellare i seguenti unicorni:
		            ${JSON.stringify(filter)}`)) {
		let httpR = await inviaRichiesta("DELETE", currentCollection, filter)
		if(httpR.status==200) {
			console.log(httpR.data);
			alert(httpR.data.deletedCount + " record rimossi correttamente")
			getData()
		}
		else
			alert(httpR.status + " : " + httpR.err)					
	}
})


async function patchCurrent(_id) {
	let httpR = await inviaRichiesta("GET", currentCollection + `/${_id}`)
	if(httpR.status==200) {
		divDettagli.innerHTML=""
		let current = httpR.data
		// rimuovo la chiave _id
		delete(current["_id"])
		
		let textArea = document.createElement("textArea")
		divDettagli.append(textArea)
		textArea.value = JSON.stringify(current, null, 2)
		// Imposto altezza textArea al valore del contenuto
		textArea.style.height = textArea.scrollHeight + "px"
		
		add_TextArea_Buttons("PATCH", _id)
	}
	else
		alert(httpR.status + " : " + httpR.err)		
}
	

async function putCurrent(_id) {
	divDettagli.innerHTML=""
	let textArea = document.createElement("textArea")
	divDettagli.append(textArea)
	textArea.style.height = "100px"
	textArea.value = '{\n "$inc":{"vampires": 2}  \n}'
	add_TextArea_Buttons("PUT", _id)
}


btnUpdate.addEventListener("click", function() {
	divDettagli.innerHTML=""
	let textArea = document.createElement("textArea")
	divDettagli.append(textArea)
	textArea.style.height = "100px"
	textArea.value = 
	 '{\n "filter":{"gender": "m"}, \n "action":{"$inc":{"vampires": 1}} \n }'
	add_TextArea_Buttons("PUT")
})

