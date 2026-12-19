// Generado desde evolucion-astra-03/mesa/app/motor.js · sha256 250078a16cb33c443360d9c415442b28d88354db1ab7f2c4850c6dc288cd2101
// Reglas idénticas al motor A02.20261217.3. No editar aquí.

'use strict'
const version='A02.20261217.3'
const scenarios={
IND:{line:'IND II + III',name:'Menorca',title:'Modernizar dos líneas',area:'Illes Balears',tag:'Un centro · una solicitud',article:'IND.pdf#page=8',cite:'BOIB 159 · anexo 1, pp. 6–9',deadline:'18 feb 2027 · 23:59',range:'18 ene 2027 · 10:00 a 18 feb 2027 · 23:59',brief:'Separar maquinaria y moldes del control de producción. «Prefabricados Ciutadella» es solo el nombre de trabajo. Falta un documento nominativo del operador.',deliver:'Recepción por activo, número de serie, licencia instalada, lote de prueba, acta de bloqueo y liberación. Medir ciclos y unidades conformes por turno. El objetivo conjunto de 230 m²/día sigue sin medir.',role:'El industrial acredita su centro y compra los equipos. CUEVA podría ofertar el control de planta, el historial de lote y la conexión con expedición. Revisar vinculación y ofertas antes de seleccionar proveedor.',stage:'Acreditar operador, centro y grupo. Desglosar dos paquetes sin compartir activos. Recabar tres ofertas por contratación sujeta, salvo excepción acreditada. Los 60.000 € de producción tienen origen en el borrador, el desglose y los costes digitales son simulados.',rows:[
['II','Célula de producción',36000,'activo','Adquisición, instalación y transporte de maquinaria integrada. Anexo 1, tercero 3.2.a.'],
['II','Conjunto de moldes',24000,'activo','Confirmar uso en el centro y fabricación del producto. Tercero 3.2.e.'],
['III','Medición y control de línea',9400,'activo','Equipo integrado en el sistema productivo. Tercero 3.3.b.'],
['III','Licencia productiva e instalación',5600,'activo','Software ligado al proceso, con instalación y aceptación separables. Tercero 3.3.d.'],
['III','Cuotas SaaS periódicas',2200,'revisar','Sin criterio acreditado para esta suscripción. La mención de nube en 3.3.c no basta. Excluida del cálculo.'],
['III','Accesorio independiente',480,'activo','Comprobar el mínimo individual de concepto y factura. Cuarto 1.3 y 3.'],
['III','Formación de manejo',0,'formacion','Solo manejo de la inversión. Ayuda máxima de formación de 600 € en III.'],
['II','Formación de maquinaria',0,'formacion','Solo manejo de la inversión. Ayuda máxima de formación de 600 € en II.']
]},
L3:{line:'PERTE L3',name:'Validación',title:'Validar un panel residencial',area:'España',tag:'Producto innovador · evaluación técnica',article:'Sede.pdf#page=9',cite:'Resolución · arts. 9 y 10',deadline:'16 feb 2027 · calculado',range:'Desde 17 dic 2026 · fin calculado 16 feb 2027',brief:'Una nueva variante de fachada necesita acreditar sus prestaciones. El proyecto debe culminar con la evaluación o validación técnica favorable del producto.',deliver:'Definir prestaciones, ensayos y organismo competente. Asignar a cada muestra una versión, lote y cadena de custodia. Cerrar el expediente con el documento favorable. Un informe de ensayo aislado no cumple la finalidad.',role:'El titular del producto solicita y responde del expediente. CUEVA puede enlazar evidencia de muestras y control de fabricación. La evaluación corresponde a la entidad técnica competente.',stage:'Pedir al evaluador el alcance de la nueva variante, la hoja de ruta, el plazo y la oferta. Comparar el alcance con cualquier evaluación vigente. Plazo máximo de 24 meses desde el día siguiente a la concesión.',rows:[
['L3','Personal técnico propio',14000,'personal','Dedicación efectiva acreditada por partes. Activa el tipo fijo del 15 %.'],
['L3','Procedimiento de evaluación',17000,'servicio','Intervención de organismo competente vinculada al resultado final.'],
['L3','Ensayos del panel',11500,'servicio','Deben integrarse en el procedimiento de evaluación.'],
['L3','Control de fabricación exigido',5400,'servicio','Acreditar necesidad para la validación. Separar implantación productiva ordinaria.'],
['L3','Renovación sin innovación',4000,'fuera','La renovación periódica del certificado no incorpora una variante nueva. Art. 10.3.2.']
]},
L1:{line:'PERTE L1',name:'Fábrica a escala',title:'Transformar la fábrica',area:'España',tag:'Cambio sustancial · solo pyme',article:'Sede.pdf#page=12',cite:'Resolución · arts. 8, 10 y 13',deadline:'16 feb 2027 · calculado',range:'Desde 17 dic 2026 · fin calculado 16 feb 2027',brief:'Simulación independiente de una pyme fabricante. Integrar diseño, órdenes, lotes y montaje con un método nuevo y medible. La compra de maquinaria por sí sola resulta insuficiente.',deliver:'Comparar tiempos y capacidad antes y después, con registro BIM, control de no conformidades y evidencia de montaje. Puesta en marcha en 24 meses y al menos tres meses consecutivos de operación y medición dentro de los 27 meses.',role:'Solicita la pyme industrial. CUEVA podría aportar identificación interoperable y control integrado. Separar licencias amortizables de transferencia real de conocimiento y de soporte recurrente.',stage:'Antes de comprometer trabajos, verificar la dimensión de grupo y la actividad de dos años. Aportar cuadro de amortización, uso, conocimiento transferido y prueba de financiación y garantía.',rows:[
['L1','Personal de implantación',220000,'personal','Dedicación y partes de trabajo. El 15 % se aplica únicamente al personal válido.'],
['L1','Célula industrial integrada',900000,'amort','Amortización durante el uso en proyecto. Vida útil y dedicación son hipótesis, no coeficientes fiscales.',24,120,100],
['L1','Licencia del sistema de planta',90000,'amort','Imputación como instrumental por uso, separada del mantenimiento. Verificar plan contable.',24,48,100],
['L1','Transferencia de conocimiento',65000,'servicio','Exigir transferencia técnica contractual y plena competencia. Una consultoría sin transferencia queda fuera.'],
['L1','Formación de operarios',12000,'fuera','Exclusión expresa en L1, art. 10.2.2.c.'],
['L1','Soporte anual ordinario',6000,'fuera','Mantenimiento rutinario tras la implantación. Art. 10.2.2.d.']
]}}
const tests={
operador:['Titular y centro identificados','Documento nominativo vigente que vincule al operador con el centro. No deducirlo de una marca o domicilio.'],
pyme:['Tamaño de pyme acreditado','Plantilla, cuentas y cálculo del grupo, incluyendo asociadas y vinculadas. Una gran empresa no cumple esta línea.'],
balear:['Sede y centro en Illes Balears','Verificar sede social en Menorca para aplicar el límite de 175.000 €, un centro por solicitud, IAE industrial y registro aplicable.'],
plazoIND:['Instalación, pago y justificación','Inversión instalada, operativa, facturada y pagada entre 25/09/2026 y 30/09/2027. Justificar hasta 05/10/2027 o fecha posterior de resolución.'],
compra:['Coste productivo y ofertas','Probar relación con IAE y facturas de al menos 500 € por concepto. Desde 15.000 € en suministros o servicios, tres ofertas de proveedores distintos salvo excepción documentada.'],
legal:['Forma privada y actividad de dos años','Sociedad mercantil inscrita en España o entidad admisible con personalidad jurídica. Acreditar dos años de actividad propia al cierre, IAE y cuentas depositadas. Verificar cada integrante.'],
res:['Sistema permanente y residencial','Fabricación controlada fuera de la obra, elementos industriales, incorporación permanente a vivienda, montaje previsto y trazabilidad durante la vida útil. Adjuntar evidencia objetiva.'],
territorio:['Actuación en España','Aportar localización, medios e implantación nacional. El Plan Estatal tiene un ámbito y convenios propios.'],
cambio:['Método sustancialmente nuevo','Comparar flujo anterior y posterior. La mera reposición o aumento sin innovación no sirve.'],
efecto:['Solicitud antes del primer compromiso','Comprobar la primera orden firme, adquisición o inicio. Un pedido vinculante anterior a la solicitud invalida el efecto incentivador de L1. Un presupuesto preliminar no equivale por sí solo a un pedido.'],
final:['Evaluación favorable como resultado','Aportar programa técnico y organismo de evaluación. Un ensayo aislado, la digitalización genérica o la mera renovación no satisfacen L3.'],
nueva:['Innovación y alcance diferenciado','Identificar la variante nueva, necesidad de validación y diferencias frente a documentos ya emitidos.'],
tiempo:['Gastos en periodo admisible','Comprobar que los gastos se producen desde el día siguiente a la solicitud y antes de terminar el plazo de ejecución.'],
propio:['Sin costes duplicados ni incompatibilidad','Cruzar facturas, horas y activos. El PERTE impide financiar dos veces el mismo coste. IND añade incompatibilidad para la actuación con otras líneas de la Dirección General o Consejería convocante.'],
capaz:['Solvencia y ausencia de prohibiciones','Verificar depósitos, insolvencia, obligaciones tributarias, Seguridad Social y prohibiciones. En L1 descartar empresa en crisis. En PERTE verificar morosidad y capacidad para la garantía.'],
sub:['Contratación y vinculaciones revisadas','Clasificar compras y subcontratación real. Tope global del 90 %. Contrato escrito y autorización previa cuando se superan conjuntamente el 20 % de ayuda y 60.000 €. Vinculadas requieren autorización expresa y límite de coste efectivo.'],
minimis:['Empresa única y acumulación','Aportar relación de ayudas de minimis de la empresa única en tres años. Revisar conjuntamente IND y L3 si corresponden al mismo perímetro.'],
}
const checklists={IND:['operador','pyme','balear','compra','plazoIND','propio','capaz','minimis'],L3:['operador','legal','territorio','res','final','nueva','tiempo','sub','propio','capaz','minimis'],L1:['operador','pyme','legal','territorio','res','cambio','efecto','tiempo','propio','capaz','sub']}
function sample(k,fail=false){
 let values={}
 for(const x of checklists[k])values[x]=fail?'yes':'pending'
 if(fail&&k==='L1')values.efecto='no'
 return {key:k,fail,solvencia:fail?'15':'',calidad:fail?'64':'',values,notas:{},spent:'',ref:fail?'2026-12-21':'',prior:fail?'2026-12-18':'',attached:'',items:scenarios[k].rows.map(([program,label,importe,tipo,motivo,meses,vida,uso],i)=>({id:k+'-'+String(i+1).padStart(2,'0'),importe,meses,vida,uso,horas:tipo==='personal'?(k==='L1'?4400:280):undefined,activo:true,justificante:''}))}
}
function validNumber(x,top=1e9){return x!==''&&x!=null&&isFinite(Number(x))&&Number(x)>=0&&Number(x)<=top}
const moneyRound=x=>Math.round(x*100)/100
function resolve(s,others=[]){
 let k=s.key,isIND=k==='IND',fail=[],need=[],explain=[],raw=0,base=0,pers=0
 const block=(reason)=>{if(!fail.includes(reason))fail.push(reason)}
 const pending=reason=>{if(!need.includes(reason))need.push(reason)}
 let docList=new Set()
 const rows=s.items.map((row,i)=>{
  const [pr,label,amount,type,why]=scenarios[k].rows[i]
  let n=validNumber(row.importe)?moneyRound(+row.importe):null,b=n,tag='Computable',note=why
  if(n==null){block('Corregir el importe de '+label);tag='Revisar';b=null}
  else if(!row.activo){b=0;tag='Retirado'}
  else if(!n){b=0;tag='Sin gasto'}
  else{
   raw+=n
   if(type==='fuera'||type==='revisar'||isIND&&n<500){b=0;tag=type==='revisar'?'En reserva':'Excluido';if(isIND&&n<500)note='El concepto no alcanza 500 € sin IVA. No se agrupa de forma artificial.'}
   else if(type==='amort'){
    if(!validNumber(row.meses,27)||!validNumber(row.uso,100)||!validNumber(row.vida,1200)||Number(row.vida)<1||Number(row.meses)>Number(row.vida)){block('Revisar meses, vida útil y uso de '+label);tag='Revisar';b=null}
    else{b=moneyRound(n*Number(row.meses)/Number(row.vida)*Number(row.uso)/100);tag='Amortización'}
   }else if(type==='personal'){
     if(!validNumber(row.horas,10000000)||+row.horas<=0){block('Revisar horas de personal');b=null;tag='Revisar'}
     else{b=moneyRound(Math.min(n,+row.horas*60));pers+=b;tag=b<n?'Límite 60 €/h':'Personal';note='Máximo de 60 €/h por persona. Desglosar para validar cada perfil y hora. La simulación supone coste uniforme. Grupos y medios de acreditación según el art. 10. '+why}
   }
   if(b>0&&row.justificante?.trim()){
    const doc=row.justificante.toUpperCase().trim()
    if(docList.has(doc)||others.some(p=>p.key!==k&&p.items.some((x,j)=>x.activo&&Number(x.importe)>0&&x.justificante.toUpperCase().trim()===doc&&!['fuera','revisar'].includes(scenarios[p.key].rows[j][3]))))block('Coste repetido · '+doc)
    docList.add(doc)
   }
  }
  return {...row,label,pr,type,why:note,n,b,tag}
 })
 const extra=moneyRound(pers*.15)
 if(!isIND)rows.push({id:k+'-GG',pr:k,label:'Gastos generales · 15 %',type:'auto',n:extra,b:extra,tag:'Calculado',why:'Porcentaje fijo sobre personal justificado. No volver a incluir consumibles a tanto alzado.',activo:true})
 raw=moneyRound(raw+extra)
 let grants=[]
 for(let pr of isIND?['II','III']:[k]){
  const lines=rows.filter(x=>x.pr===pr)
  let sum=moneyRound(lines.reduce((a,x)=>a+(x.b??0),0)),form=lines.filter(x=>x.type==='formacion').reduce((a,x)=>a+(x.b??0),0)
  const min=isIND?5000:k==='L1'?500000:35000
  const rate=pr==='II'?sum<=67000?.4:.3:pr==='L3'?1:.5
  const cap=pr==='II'&&sum<=67000?20000:pr==='L3'?50000:pr==='L1'?5e6:null
  const ok=sum>=min
  const participates=!isIND||lines.some(x=>x.activo&&x.n>0)
  const theoretical=moneyRound(Math.min(cap??Infinity,(sum-form)*rate+Math.min(form*rate,600)))
  if(!ok&&participates)block(`${pr} queda por debajo de ${min.toLocaleString('de-DE')} € financiables`)
  grants.push({pr,sum,rate,min,cap,ok,participates,theoretical:ok?theoretical:null})
  base+=sum
 }
 if(!grants.some(g=>g.participates))block('Falta una inversión activa')
 let ceiling=moneyRound(Math.min(isIND?175000:Infinity,grants.reduce((a,g)=>a+(g.theoretical??0),0)))
 if(k!=='L1'){
  if(s.spent==='')pending('Saldo de minimis por documentar')
  else if(!validNumber(s.spent))block('Importe previo de minimis incorrecto')
  else{let left=Math.max(0,300000-Number(s.spent));if(left>0&&left<ceiling){pending('Reformular la ayuda pedida para respetar el margen de minimis. No se presupone ajuste de oficio');explain.push('Se muestra el saldo como máximo orientativo. No sumar otras solicitudes del mismo grupo sin recalcular el margen.')};ceiling=moneyRound(Math.min(ceiling,left));if(left<=0)block('Sin margen de minimis para este escenario')}
 }
 if(s.prior&&s.ref&&s.prior<=s.ref&&k!=='IND'&&!(k==='L1'&&s.values.efecto==='no'))block(k==='L1'?'Pedido firme anterior o simultáneo a la solicitud':'Gasto previo o del mismo día fuera de periodo')
 if(!isIND){
  for(const [field,title,min,max] of [['solvencia','Solvencia',8,20],['calidad','Calidad técnica',35,80]]){
   const v=s[field]
   if(v==='')pending('Falta estimar '+title.toLowerCase()+' según el baremo')
   else if(!validNumber(v,max))block(title+' fuera de escala')
   else if(+v<min)block(title+' por debajo de '+min+' sobre '+max+' en la estimación')
  }
 }else{
   if(s.prior&&(s.prior<'2026-09-25'||s.prior>'2027-09-30'))block('Primera factura fuera del periodo IND')
   if(!s.ref||!s.prior)pending('Fechas de solicitud y primera factura por documentar')
 }
 if(s.ref&&(s.ref<(isIND?'2027-01-18':'2026-12-17')||s.ref>(isIND?'2027-02-18':'2027-02-16')))block('Fecha fuera de la ventana de referencia. Contrastar sede y modificaciones')
 for(let x of checklists[k]){
  if(s.values[x]==='no')block(tests[x][0])
  else if(s.values[x]!=='yes')pending(tests[x][0])
  else if(!s.fail&&!s.notas[x]?.trim())pending('Falta referencia · '+tests[x][0])
 }
 if(s.fail&&s.values.efecto!=='no')pending('Simulacro sin documentación real')
 if(!isIND&&(!s.prior||!s.ref))pending('Comparar fecha de solicitud y primer compromiso o gasto')
 if(!isIND&&s.items.some(x=>x.activo&&Number(x.importe)>=15000))explain.push('Identificar los contratos que requieren ofertas previas. Separar compra instrumental y ejecución por terceros.')
 if(isIND&&raw>=15000)explain.push('Revisar tres ofertas previas por proyecto de servicios o suministros desde 15.000 €. Documentar excepciones y selección.')
 if(!isIND)explain.push('Garantía por el anticipo antes de concesión. Plazo de 15 días hábiles desde el requerimiento.')
 base=moneyRound(base)
 const invalid=rows.some(x=>x.b===null)
 const available=fail.length===0?ceiling:null
 return {rows,grants,base:invalid?null:base,raw:invalid?null:raw,extra,ceiling:available,net:available!=null?moneyRound(raw-available):null,co:available!=null?moneyRound(base-available):null,need,fail,explain,status:fail.length?'Bloqueado':need.length?'Por acreditar':'Revisión final',key:k}
}
export {resolve,sample,scenarios,checklists,tests,version,moneyRound}

