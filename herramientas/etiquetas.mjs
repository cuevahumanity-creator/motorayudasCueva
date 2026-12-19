// Juicios manuales de relevancia (0–3) por proyecto y programa. Prevalecen sobre el etiquetado débil.
// Criterio editorial de EDRO / CUEVA a 19/12/2026: 3 = primera opción, 2 = buena, 1 = marginal, 0 = no encaja.
// Los regionales se añaden en REGIONALES (al final) según el territorio del proyecto.
const neg = ids => Object.fromEntries(ids.map(i => [i, 0]))
const NO_INVERSOR = neg(['int-icex-innova-invest', 'int-aecid-innovacion', 'int-fiem-ucrania-reconstruccion', 'int-esa-bic-espana', 'int-esa-business-applications', 'int-banco-mundial-adquisiciones', 'int-onu-ungm-compras', 'es-fundae-formacion-bonificada', 'es-miteco-cae'])
export const ETIQUETAS = {
  'p-dpp-construccion': { ...NO_INVERSOR, 'ue-horizon-cl6-ecodiseno-productos-construccion': 3, 'ue-horizon-neb-componentes-modulares-offsite': 3, 'ue-horizon-cl5-built4people-circularidad-lca': 3, 'ue-digital-europe-espacios-datos-cumplimiento': 2, 'ue-horizon-neb-entornos-construccion-circular': 2, 'es-perte-vivienda-l2': 3, 'es-cdti-misiones': 3, 'es-cdti-pid-cooperacion-nacional': 3, 'es-cdti-pid-individual': 2, 'ue-eic-accelerator': 2, 'ue-eurostars': 2, 'es-aei-colaboracion-publico-privada': 2, 'es-ico-crecimiento-construccion-industrializada': 2, 'es-aeat-deduccion-idi-art35': 1, 'ue-life-economia-circular-calidad-vida': 2 },
  'p-menorca-islab': { ...NO_INVERSOR, 'es-perte-vivienda-l1': 0, 'es-ico-crecimiento-construccion-industrializada': 2, 'es-mincotur-edih-servicios-pymes': 2, 'ue-digital-europe-edih': 2, 'es-mincotur-faiip': 1, 'ue-horizon-cl4-made-in-europe-fabricacion-avanzada': 0, 'ue-eic-accelerator': 0, 'int-eureka-cluster-itea4': 0, 'int-eureka-cluster-smart': 0, 'ue-horizon-cl4-apply-ai-robotica-industrial': 0 },
  'p-moolde-circular': { ...NO_INVERSOR, 'ue-life-economia-circular-calidad-vida': 3, 'ue-horizon-cl6-ecodiseno-productos-construccion': 3, 'ue-horizon-cl4-made-in-europe-remanufactura': 2, 'ue-horizon-neb-entornos-construccion-circular': 2, 'es-miteco-perte-economia-circular': 2, 'es-cdti-pid-cooperacion-nacional': 3, 'es-cdti-pid-individual': 2, 'ue-eit-rawmaterials-booster': 1, 'ue-innovation-fund-pymes': 1, 'es-perte-vivienda-l3': 1, 'es-perte-vivienda-l2': 2 },
  'p-nanca-validacion': { ...NO_INVERSOR, 'es-perte-vivienda-l3': 3, 'es-perte-vivienda-l2': 2, 'es-mivau-plan-estatal-vivienda-2026-2030': 2, 'es-cdti-lic': 1, 'ue-neb-premios': 1, 'int-eureka-cluster-smart': 0, 'int-eureka-cluster-itea4': 0, 'ue-eic-accelerator': 0, 'ue-horizon-cl4-apply-ai-robotica-industrial': 0 },
  'p-fabricante-l1': { ...NO_INVERSOR, 'es-perte-vivienda-l1': 3, 'es-ico-crecimiento-construccion-industrializada': 3, 'es-cdti-lic': 2, 'es-mincotur-faiip': 2, 'es-cdti-pid-individual': 2, 'es-aeat-deduccion-idi-art35': 1, 'ue-horizon-cl4-made-in-europe-fabricacion-avanzada': 1, 'ue-eic-accelerator': 0 },
  'p-smart-ports': { ...NO_INVERSOR, 'es-puertos-40-ideas-comerciales': 3, 'es-puertos-40-precomercial': 3, 'ue-horizon-mision-oceano-puertos-verdes': 3, 'ue-cef-transporte-puertos': 1, 'ue-interreg-euro-med': 1, 'ue-eit-urban-mobility-innovacion-estrategica': 1, 'es-cdti-pid-individual': 2, 'es-mciu-fid-cpi': 2, 'int-cdti-skit-corea-kaia': 1 },
  'p-ciudad-mantenimiento': { ...NO_INVERSOR, 'es-mciu-fid-cpi': 3, 'ue-horizon-mision-ciudades-cpp': 3, 'ue-iniciativa-urbana-europea-acciones-innovadoras': 2, 'ue-horizon-mision-ciudades-logistica-circular': 1, 'ue-eit-urban-mobility-innovacion-estrategica': 2, 'ue-investeu': 1, 'es-redes-redia': 1, 'ue-eic-accelerator': 0 },
  'p-pastor-aereo': { ...NO_INVERSOR, 'es-mincotur-perte-agroalimentario': 2, 'ue-eit-food': 3, 'es-enisa-programas-sectoriales': 2, 'es-cdti-pid-individual': 2, 'es-cdti-lic': 2, 'ue-horizon-cl4-apply-ai-robotica-industrial': 0, 'int-eureka-cluster-smart': 0 },
  'p-botella-vino': { ...NO_INVERSOR, 'ue-eit-food': 2, 'es-icex-next': 2, 'int-icex-next': 2, 'es-mincotur-perte-agroalimentario': 1, 'es-cdti-lic': 2, 'ue-digital-europe-edih': 1 },
  'p-residuos': { ...NO_INVERSOR, 'ue-life-economia-circular-calidad-vida': 3, 'es-miteco-perte-economia-circular': 2, 'ue-horizon-mision-ciudades-logistica-circular': 3, 'ue-horizon-cl6-ccri-fabricacion-urbana': 2, 'es-mciu-fid-cpi': 2, 'es-cdti-pid-cooperacion-nacional': 2 },
  'p-nemus': { ...NO_INVERSOR, 'es-perte-vivienda-l3': 0, 'es-cdti-lic': 2, 'es-cdti-pid-individual': 2, 'ue-neb-premios': 2, 'es-mciu-fid-cpi': 1, 'ue-life-economia-circular-calidad-vida': 1 },
  'p-neuronas-hogar': { ...NO_INVERSOR, 'ue-horizon-cl4-human-ai-colaboracion-operarios': 1, 'ue-horizon-cl5-built4people-circularidad-lca': 2, 'ue-eic-accelerator': 3, 'ue-eurostars': 3, 'es-cdti-pid-individual': 3, 'es-cdti-misiones': 2, 'es-redes-redia': 1, 'es-perte-vivienda-l2': 2, 'int-eureka-cluster-itea4': 3, 'int-eureka-cluster-celtic-next': 2, 'ue-digital-europe-espacios-datos-cumplimiento': 2 },
  'p-vector-operario': { ...NO_INVERSOR, 'ue-eic-accelerator': 3, 'ue-horizon-cl4-human-ai-colaboracion-operarios': 3, 'ue-horizon-cl5-robotica-automatizacion-obra': 2, 'es-cdti-neotec': 3, 'es-cdti-pid-individual': 3, 'ue-eit-ai-robotics-factoryx': 2, 'int-eureka-cluster-itea4': 2 },
  'p-crecimiento': { ...NO_INVERSOR, 'es-enisa-prestamo-participativo': 3, 'es-cdti-neotec': 3, 'es-cdti-innvierte': 3, 'ue-eic-accelerator': 3, 'es-ico-axis-next-tech': 2, 'int-bei-venture-debt': 2, 'ue-investeu': 2, 'es-cersa-sgr-avales': 1, 'ue-eit-comunidad-neb-catalyse': 2 },
  'p-internacional': { ...NO_INVERSOR, 'ue-eurostars': 3, 'int-eureka-network-projects-abierta': 3, 'int-iberoeka-cyted': 3, 'es-cdti-pid-cooperacion-internacional': 3, 'int-cdti-innoglobal': 2, 'es-icex-next': 2, 'int-icex-next': 2, 'int-bid-lab': 2, 'int-eureka-america-brasil-chile-canada': 2, 'es-cofides-fonpyme': 1, 'int-icex-desafia': 2 },
  'p-recycled-tags': { ...NO_INVERSOR, 'ue-life-economia-circular-calidad-vida': 2, 'ue-horizon-cl4-made-in-europe-remanufactura': 2, 'ue-eic-pathfinder': 2, 'es-cdti-pid-cooperacion-nacional': 3, 'es-aei-colaboracion-publico-privada': 3, 'ue-eit-rawmaterials-booster': 1 },
  'p-pliega': { ...NO_INVERSOR, 'es-cdti-pid-individual': 2, 'es-cdti-lic': 2, 'es-perte-vivienda-l3': 1, 'ue-eic-accelerator': 1 },
  'p-piedra': { ...NO_INVERSOR, 'es-cdti-lic': 2, 'es-mincotur-edih-servicios-pymes': 2, 'ue-digital-europe-edih': 2, 'ue-horizon-cl6-ecodiseno-productos-construccion': 1 },
  'p-alsina-saas': { ...NO_INVERSOR, 'es-cdti-pid-individual': 3, 'es-cdti-lic': 2, 'ue-horizon-cl4-made-in-europe-fabricacion-avanzada': 2, 'int-eureka-cluster-smart': 2, 'ue-eurostars': 1, 'es-aeat-deduccion-idi-art35': 1 }
}
// Programas regionales: grado según el territorio del proyecto (se completan al recibir el catálogo regional)
export const REGIONALES = {
  'p-dpp-construccion': { 'reg-cat-rd-projectes': 2, 'reg-cat-innovacio-tecnologica': 3, 'reg-cat-exploracio-tecnologica': 1, 'reg-cat-cupons-ia': 1 },
  'p-menorca-islab': { 'reg-bal-ind2027-iii': 3, 'reg-bal-ind2027-ii': 3, 'reg-bal-ind2027-i': 2, 'reg-bal-const-construccion': 1, 'reg-bal-innovacio-2025-2027': 2, 'reg-bal-gi-grans-inversions': 0 },
  'p-moolde-circular': { 'reg-cat-rd-projectes': 2, 'reg-cat-innovacio-tecnologica': 2, 'reg-cat-inversions-productives': 1 },
  'p-nanca-validacion': { 'reg-cat-innovacio-tecnologica': 2, 'reg-cat-exploracio-tecnologica': 1 },
  'p-smart-ports': { 'reg-cat-innovacio-tecnologica': 2, 'reg-cat-rd-projectes': 1 },
  'p-pastor-aereo': { 'reg-cnt-industria40': 1, 'reg-cnt-id-economia-circular': 0 },
  'p-neuronas-hogar': { 'reg-cat-rd-projectes': 2, 'reg-cat-innovacio-tecnologica': 2, 'reg-cat-cupons-ia': 2 },
  'p-vector-operario': { 'reg-cat-startup-capital': 3, 'reg-cat-innovacio-tecnologica': 2, 'reg-cat-cupons-ia': 2 },
  'p-crecimiento': { 'reg-cat-startup-capital': 3, 'reg-cat-icf-industria40': 1 },
  'p-internacional': { 'reg-cat-promocio-internacional': 3 },
  'p-recycled-tags': { 'reg-cat-rd-projectes': 3, 'reg-cat-exploracio-tecnologica': 2 },
  'p-alsina-saas': { 'reg-cat-inversions-productives': 2, 'reg-cat-icf-industria40': 2, 'reg-cat-innovacio-tecnologica': 2 }
}
for (const [pid, m] of Object.entries(REGIONALES)) Object.assign(ETIQUETAS[pid] ||= {}, m)
// Exclusiones sectoriales editoriales (sin sobrescribir juicios ya fijados)
const setIf = (pid, id, g) => { const m = ETIQUETAS[pid] ||= {}; if (m[id] == null) m[id] = g }
for (const pid of Object.keys(ETIQUETAS)) {
  if (pid !== 'p-smart-ports') for (const id of ['es-puertos-40-ideas-comerciales', 'es-puertos-40-precomercial', 'ue-horizon-mision-oceano-puertos-verdes', 'ue-cef-transporte-puertos', 'int-cdti-skit-corea-kaia']) setIf(pid, id, 0)
  if (!['p-fabricante-l1', 'p-alsina-saas'].includes(pid)) setIf(pid, 'es-perte-vivienda-l1', 0)
  if (['p-pastor-aereo', 'p-botella-vino', 'p-residuos', 'p-smart-ports', 'p-ciudad-mantenimiento', 'p-pliega', 'p-piedra', 'p-crecimiento', 'p-internacional', 'p-nemus'].includes(pid)) for (const id of ['es-perte-vivienda-l2', 'es-perte-vivienda-l3', 'es-mivau-plan-estatal-vivienda-2026-2030', 'es-ico-crecimiento-construccion-industrializada']) setIf(pid, id, 0)
  if (pid !== 'p-ciudad-mantenimiento') setIf(pid, 'es-mciu-fid-cpi', 0)
  if (pid !== 'p-internacional') for (const id of ['int-fiem-pymes-proyectos', 'int-cesce-cuenta-estado', 'int-cofides-fiex-fonpyme', 'es-cofides-fiex', 'es-cofides-fonpyme', 'int-bid-invest']) setIf(pid, id, 0)
}
