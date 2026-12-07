'use strict';

const varExcelMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const excelMain = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const excelRel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const excelPackageRel = 'http://schemas.openxmlformats.org/package/2006/relationships';

function excelText(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'\uFFFD')
    .replace(/_x[\da-f]{4}_/gi,match=>'_x005F_'+match.slice(1))
    .replace(/[&<>"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char]));
}

function excelValue(value) {
  return typeof value==='number'
    ? '<v>'+value+'</v>'
    : '<is><t xml:space="preserve">'+excelText(value)+'</t></is>';
}

function excelFormValue(value, kind) {
  if (kind==='number' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  if (kind==='date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const days = Date.parse(value)/86400000;
    if (Number.isFinite(days) && days>=-25508) return days+25569;
  }
  return value;
}

function excelAttachmentName(cell, kind, index, original, extension) {
  const name = (original || '').split(/[/\\]/).pop().replace(/[^\p{L}\p{N}._-]+/gu,'_').slice(0,100);
  return cell+'-'+kind+'-'+index+'-'+(name || 'archivo.'+extension);
}

async function buildVarExcel(visit, fields, includeFiles, scoreLabel) {
  const response = await fetch('./var-excel-template.xlsx');
  if (!response.ok) throw Error('Plantilla Excel no disponible');
  const {unzipSync,zipSync,strFromU8,strToU8} = fflate;
  const workbook = unzipSync(new Uint8Array(await response.arrayBuffer()));
  const read = path=>strFromU8(workbook[path]);
  const write = (path,xml)=>{workbook[path]=strToU8(xml);};
  const insert = (path,before,xml)=>write(path,read(path).replace(before,xml+before));

  const values = new Map();
  const rows = [];
  const pictures = [];
  const attachments = {};
  const seen = new Set();
  const addRow = (cells,height=0)=>{
    const row = rows.length+1;
    rows.push('<row r="'+row+'"'+(height?' ht="'+height+'" customHeight="1"':'')+'>'+
      cells.map((value,column)=>'<c r="'+String.fromCharCode(65+column)+row+'" t="inlineStr">'+excelValue(value)+'</c>').join('')+'</row>');
    return row;
  };

  addRow(['VAP Terreno · Demostración no oficial']);
  addRow(['Puntuación VAR de la aplicación',scoreLabel]);
  addRow(['Estado',visit.state==='closed'?'Cerrada':'Abierta']);
  addRow(['Celda','Ítem','Valor registrado','Nota o transcripción','Archivo de evidencia','Vista previa']);
  for (const field of fields) {
    const {cell,kind,label} = field;
    const item = visit.items[cell];
    if (!item || seen.has(cell)) continue;
    seen.add(cell);
    if (item.value !== '') values.set(cell,excelFormValue(item.value,kind));
    if (item.value || item.note) {
      const chunks = (item.note || '').match(/[\s\S]{1,16000}/gu) || [''];
      for (const note of chunks) addRow([cell,label,item.value,note]);
    }

    for (const [index,photo] of (item.photos || []).entries()) {
      const ext = {'image/jpeg':'jpeg','image/png':'png'}[photo.blob.type];
      const name = excelAttachmentName(cell,'foto',index+1,photo.name,ext || 'img');
      const row = addRow([cell,label,'','',name],ext?105:0);
      if (ext || includeFiles) {
        const bytes = new Uint8Array(await photo.blob.arrayBuffer());
        if (includeFiles) attachments['Evidencias/'+name]=[bytes,{level:0}];
        if (ext) {
          const id = pictures.length+1;
          workbook['xl/media/vap-'+id+'.'+ext]=[bytes,{level:0}];
          pictures.push({id,row,ext,name});
        }
      }
    }
    if (item.audio?.blob) {
      const audio = item.audio.blob;
      const extension = {'audio/mp4':'m4a','audio/x-m4a':'m4a','audio/mpeg':'mp3','audio/wav':'wav','audio/ogg':'ogg','audio/webm':'webm','video/mp4':'mp4','video/webm':'webm'}[audio.type.split(';')[0]] || 'audio';
      const name = excelAttachmentName(cell,'audio',1,'',extension);
      addRow([cell,label,'','',name]);
      if (includeFiles) attachments['Evidencias/'+name]=[new Uint8Array(await audio.arrayBuffer()),{level:0}];
    }
  }

  const form = 'xl/worksheets/sheet1.xml';
  write(form,read(form).replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,(original,attrs,body)=>{
    const cell = attrs.match(/\br="([A-Z]+\d+)"/)?.[1];
    if (!values.has(cell) || /<f\b/.test(body || '')) return original;
    const value = values.get(cell);
    const type = typeof value==='number' ? '' : ' t="inlineStr"';
    return '<c'+attrs.replace(/\s+t="[^"]*"/,'')+type+'>'+excelValue(value)+'</c>';
  }));

  const types = '[Content_Types].xml';
  const override = (part,kind)=>insert(types,'</Types>','<Override PartName="/xl/'+part+'" ContentType="application/vnd.openxmlformats-officedocument.'+kind+'+xml"/>');
  const relationship = (id,type,target)=>'<Relationship Id="'+id+'" Type="'+excelRel+'/'+type+'" Target="'+target+'"/>';
  const relationships = content=>'<Relationships xmlns="'+excelPackageRel+'">'+content+'</Relationships>';
  insert('xl/workbook.xml','</sheets>','<sheet name="Datos y evidencias" sheetId="15" r:id="rIdVap"/>');
  insert('xl/_rels/workbook.xml.rels','</Relationships>',relationship('rIdVap','worksheet','worksheets/sheet9.xml'));
  override('worksheets/sheet9.xml','spreadsheetml.worksheet');
  write('xl/worksheets/sheet9.xml','<worksheet xmlns="'+excelMain+'" xmlns:r="'+excelRel+'">'+
    '<cols><col min="1" max="1" width="28" customWidth="1"/><col min="2" max="2" width="50" customWidth="1"/>'+
    '<col min="3" max="3" width="25" customWidth="1"/><col min="4" max="5" width="55" customWidth="1"/>'+
    '<col min="6" max="6" width="36" customWidth="1"/></cols><sheetData>'+rows.join('')+'</sheetData>'+
    (pictures.length?'<drawing r:id="rId1"/>':'')+'</worksheet>');
  if (pictures.length) {
    const drawing = 'http://schemas.openxmlformats.org/drawingml/2006/';
    override('drawings/vap-evidence.xml','drawing');
    if (pictures.some(photo=>photo.ext==='png')) {
      insert(types,'<Override','<Default Extension="png" ContentType="image/png"/>');
    }
    write('xl/worksheets/_rels/sheet9.xml.rels',relationships(relationship('rId1','drawing','../drawings/vap-evidence.xml')));
    write('xl/drawings/_rels/vap-evidence.xml.rels',relationships(pictures.map(({id,ext})=>
      relationship('rId'+id,'image','../media/vap-'+id+'.'+ext)).join('')));
    write('xl/drawings/vap-evidence.xml','<xdr:wsDr xmlns:xdr="'+drawing+'spreadsheetDrawing" xmlns:a="'+drawing+'main" xmlns:r="'+excelRel+'">'+
      pictures.map(({id,row,name})=>'<xdr:oneCellAnchor><xdr:from><xdr:col>5</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>'+
        (row-1)+'</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="1905000" cy="1238250"/><xdr:pic>'+
        '<xdr:nvPicPr><xdr:cNvPr id="'+id+'" name="'+excelText(name)+'"/><xdr:cNvPicPr/></xdr:nvPicPr>'+
        '<xdr:blipFill><a:blip r:embed="rId'+id+'"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>'+
        '<xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>').join('')+'</xdr:wsDr>');
  }
  const bytes = zipSync(workbook);
  return includeFiles ? zipSync({'Informe-VAR.xlsx':[bytes,{level:0}],...attachments}) : bytes;
}
