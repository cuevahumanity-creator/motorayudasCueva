# Esquema de ficha de programa (JSON)

Cada archivo es un array JSON de objetos con estos campos (todo en español salvo nombres propios):

{
  "id": "slug-unico-en-minusculas",            // p. ej. "ue-horizon-cl4-twin-transition"
  "nombre": "Nombre oficial del programa o convocatoria",
  "organismo": "Entidad gestora",
  "ambito": "UE" | "Internacional" | "Nacional" | "Regional",
  "territorio": "UE" | "Internacional" | "España" | "<Comunidad autónoma exacta>",   // usar: Andalucía, Aragón, Principado de Asturias, Illes Balears, Canarias, Cantabria, Castilla y León, Castilla-La Mancha, Cataluña, Comunitat Valenciana, Extremadura, Galicia, Comunidad de Madrid, Región de Murcia, Navarra, País Vasco, La Rioja, Ceuta, Melilla
  "instrumento": "Subvención" | "Préstamo" | "Préstamo parcialmente reembolsable" | "Capital" | "Garantía" | "Compra pública innovadora" | "Premio" | "Incentivo fiscal" | "Bonificación" | "Servicio/asesoramiento" | "Mixto",
  "beneficiarios": ["Pyme","Gran empresa","Startup","Autónomo","Centro tecnológico","Universidad","Administración pública","Asociación/clúster","Consorcio"],
  "consorcio": "No" | "Opcional" | "Obligatorio",
  "consorcioDetalle": "p. ej. mínimo 3 entidades de 3 Estados miembros" | null,
  "trl": [min, max] | null,
  "intensidad": { "min": 0-100 | null, "max": 0-100 | null, "texto": "resumen de la intensidad" },
  "importe": { "min": euros | null, "max": euros | null, "texto": "por proyecto o beneficiario" },
  "presupuesto": "presupuesto total de la convocatoria si se conoce" | null,
  "sectores": [ de: "construccion-industrializada","vivienda","edificacion-rehabilitacion","infraestructuras","puertos-logistica","ciudad-administracion","economia-circular","materiales-plasticos","agroalimentario-ganaderia","energia","industria-manufactura","tic-software","salud","turismo","transversal" ],
  "temas": [ de: "trazabilidad","iot-rfid","gemelo-digital","ia-datos","pasaporte-digital-producto","industria-4.0","digitalizacion-pyme","economia-circular","descarbonizacion","eficiencia-energetica","i+d","innovacion","validacion-producto","internacionalizacion","emprendimiento","capital-crecimiento","formacion-talento","compra-publica-innovadora","ciberseguridad","sostenibilidad","vivienda-asequible","smart-city","logistica" ],
  "estado": "Abierta" | "Prevista" | "Recurrente" | "Permanente" | "Cerrada" | "Desconocido",
  "fechas": { "apertura": "AAAA-MM-DD" | null, "cierre": "AAAA-MM-DD" | null, "texto": "calendario tal como consta o patrón habitual" },
  "url": "URL oficial del programa (organismo gestor)",
  "fuentes": [ { "url": "...", "titulo": "...", "consultado": "2026-12-XX", "dato": "qué confirma esta fuente" } ],
  "verificado": true | false,                    // true solo si una fuente oficial consultada confirma programa y datos clave
  "descripcion": "80-140 palabras: qué financia, para quién, cómo",
  "requisitos": ["requisito clave 1", "..."],
  "cautelas": "lo que no se pudo confirmar o cambia por convocatoria" | null,
  "encajeCueva": "1-2 frases: cómo podría usarlo CUEVA, una de sus marcas o un socio (hipótesis)"
}
