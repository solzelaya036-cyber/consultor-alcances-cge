let baseDatosTitulos = [];
const archivosCSV = [
    'tablamaestro.csv'
];

let resultadosTituloSeleccionado = [];

document.addEventListener("DOMContentLoaded", async () => {
    const btnBuscarTitulos = document.getElementById("btnBuscarTitulos");
    const btnVerAlcance = document.getElementById("btnVerAlcance");
    const filtroMateria = document.getElementById("filtroMateria");

    if (btnBuscarTitulos) btnBuscarTitulos.addEventListener("click", buscarTitulosCoincidentes);
    if (btnVerAlcance) btnVerAlcance.addEventListener("click", mostrarAlcanceDelTitulo);
    if (filtroMateria) filtroMateria.addEventListener("input", filtrarMateriasTabla);

    try {
        const promesas = archivosCSV.map(async (nombreArchivo) => {
            const response = await fetch(nombreArchivo);
            const textData = await response.text();
            return parseCSVOficial(textData);
        });

        const resultadosCadaArchivo = await Promise.all(promesas);
        baseDatosTitulos = resultadosCadaArchivo.flat();
        console.log("Base de datos cargada:", baseDatosTitulos.length, "registros.");
    } catch (error) {
        console.error("Error al cargar los archivos CSV:", error);
    }
});

function normalizarTexto(texto) {
    if (!texto) return "";
    return String(texto)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}

function parseCSVOficial(text) {
    const lines = text.split(/\r\n|\n/);
    if (lines.length < 2) return [];
    
    const firstLine = lines[0];
    const separator = firstLine.includes(';') ? ';' : ',';
    const headers = firstLine.split(separator).map(h => h.trim().replace(/^"|"$/g, '').toLowerCase());
    const result = [];

    for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        
        const currentLine = lines[i].split(new RegExp(`${separator}(?=(?:(?:[^"]*"){2})*[^"]*$)`));
        const obj = {};

        headers.forEach((header, index) => {
            let val = currentLine[index] ? currentLine[index].trim() : "";
            val = val.replace(/^"|"$/g, '');
            obj[header] = val;
        });

        const valoresKeys = Object.keys(obj);
        const tituloTexto = obj.titulo || obj[valoresKeys[0]] || "";
        const unidadTexto = obj["unidad curricular"] || obj[valoresKeys[1]] || "";
        const anoTexto = obj.año || obj.ano || obj[valoresKeys[2]] || "";
        const modalidadTexto = obj.modalidad || obj[valoresKeys[3]] || "";
        const orientacionTexto = obj["especialidad/orientación"] || obj["especialidad"] || obj[valoresKeys[6]] || "";
        const alcanceTexto = obj.alcance || obj[valoresKeys[7]] || "";
        const paginaTexto = obj.página || obj.pagina || obj[valoresKeys[9]] || "";

        result.push({
            tituloLimpio: normalizarTexto(tituloTexto),
            nombreMostrado: tituloTexto,
            unidadCurricular: unidadTexto,
            ano: anoTexto,
            modalidad: modalidadTexto,
            orientacion: orientacionTexto,
            alcance: alcanceTexto,
            pagina: paginaTexto
        });
    }

    return result;
}

// Paso 1: Busca los nombres únicos de títulos que contienen la palabra ingresada
function buscarTitulosCoincidentes() {
    const inputCrudo = document.getElementById('tituloInput').value;
    const inputNormalizado = normalizarTexto(inputCrudo);
    
    if (!inputNormalizado) {
        alert("Por favor ingresa una palabra para buscar (ej. Lengua, Castellano, Psicología).");
        return;
    }

    // Filtramos títulos únicos
    const titulosUnicosMap = new Map();
    baseDatosTitulos.forEach(item => {
        if (item.tituloLimpio.includes(inputNormalizado)) {
            if (!titulosUnicosMap.has(item.tituloLimpio)) {
                titulosUnicosMap.set(item.tituloLimpio, item.nombreMostrado);
            }
        }
    });

    const selectTitulos = document.getElementById('selectTitulos');
    selectTitulos.innerHTML = '';

    if (titulosUnicosMap.size === 0) {
        alert("No se encontraron títulos que contengan esa palabra.");
        document.getElementById('listaTitulosContainer').classList.add('hidden');
        document.getElementById('resultadoContainer').classList.add('hidden');
        return;
    }

    // Llenamos el listado desplegable con los títulos exactos
    titulosUnicosMap.forEach((nombreOriginal, tituloLimpio) => {
        const option = document.createElement('option');
        option.value = tituloLimpio;
        option.textContent = nombreOriginal;
        selectTitulos.appendChild(option);
    });

    // Seleccionamos la primera opción por defecto
    selectTitulos.selectedIndex = 0;

    document.getElementById('listaTitulosContainer').classList.remove('hidden');
    document.getElementById('resultadoContainer').classList.add('hidden');
}

// Paso 2: Muestra las materias del título seleccionado en la lista
function mostrarAlcanceDelTitulo() {
    const selectTitulos = document.getElementById('selectTitulos');
    const tituloLimpioSeleccionado = selectTitulos.value;

    if (!tituloLimpioSeleccionado) {
        alert("Selecciona un título de la lista.");
        return;
    }

    // Traemos TODAS las filas que pertenecen a ese título exacto
    resultadosTituloSeleccionado = baseDatosTitulos.filter(item => item.tituloLimpio === tituloLimpioSeleccionado);

    document.getElementById('tituloNombre').innerText = resultadosTituloSeleccionado[0].nombreMostrado;
    
    renderizarTabla(resultadosTituloSeleccionado);

    document.getElementById('resultadoContainer').classList.remove('hidden');
}

function renderizarTabla(lista) {
    const cuerpoTabla = document.getElementById('cuerpoTablaMaterias');
    if (lista.length === 0) {
        cuerpoTabla.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 15px;">No hay materias que coincidan con el filtro.</td></tr>`;
        return;
    }

    cuerpoTabla.innerHTML = lista.map(item => `
        <tr>
            <td style="padding: 8px; border: 1px solid #ddd;"><strong>${item.unidadCurricular}</strong></td>
            <td style="padding: 8px; border: 1px solid #ddd;">${item.ano}</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${item.modalidad} <br><small style="color: #666;">${item.orientacion}</small></td>
            <td style="padding: 8px; border: 1px solid #ddd;">${item.alcance}</td>
            <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${item.pagina}</td>
        </tr>
    `).join('');
}

// Filtro secundario dentro del título elegido
function filtrarMateriasTabla() {
    const textoFiltro = normalizarTexto(document.getElementById('filtroMateria').value);
    
    const materiasFiltradas = resultadosTituloSeleccionado.filter(item => 
        normalizarTexto(item.unidadCurricular).includes(textoFiltro) ||
        normalizarTexto(item.ano).includes(textoFiltro) ||
        normalizarTexto(item.modalidad).includes(textoFiltro)
    );

    renderizarTabla(materiasFiltradas);
}