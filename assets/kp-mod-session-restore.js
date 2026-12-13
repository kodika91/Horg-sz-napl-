// Régi, túránként tárolt mentések. Csak olvas, a közös importáló ment.
window.kpReadSessionFiles=async function(c,read,getJson){
  const files=await read(c,c.root+'/sessions');
  if(!Array.isArray(files))throw new Error('Nem található GitHub-mentés.');
  const sessions=[];
  for(const file of files){
    if(file.type!=='file'||!/\.json$/i.test(file.name))continue;
    const data=await getJson(c,file.path);
    const row=data?.session||data;
    if(!row||!(row.id||row.date||row.sessionId))throw new Error('Hibás túrafájl: '+file.name);
    sessions.push(row);
  }
  if(!sessions.length)throw new Error('Nem található mentett túra.');
  return {sessions};
};
