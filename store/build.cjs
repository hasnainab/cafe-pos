// Store submission only. No signing keys, user data or web server files.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const os = require('node:os');
const escape = text => text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function manifest(name, publisher, display, version) {
  if (!/^[a-zA-Z0-9.-]{3,50}$/.test(name) || !/^CN=.+/.test(publisher) || !display.trim())
    throw Error('Copy Identity Name, Publisher and PublisherDisplayName from Partner Center.');
  if (!/^[1-9]\d{0,4}\.\d{1,5}\.\d{1,5}\.0$/.test(version) || version.split('.').some(x=>Number(x)>65535))
    throw Error('Use a four-part Store version ending in .0');
  return `<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
 xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
 xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
 IgnorableNamespaces="uap rescap">
 <Identity Name="${name}" Publisher="${escape(publisher)}" Version="${version}" ProcessorArchitecture="x64"/>
 <Properties>
  <DisplayName>Spill The Tea Business Hub</DisplayName>
  <PublisherDisplayName>${escape(display)}</PublisherDisplayName>
  <Logo>Assets\\Logo50.png</Logo>
 </Properties>
 <Resources><Resource Language="en-US"/></Resources>
 <Dependencies><TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0"/></Dependencies>
 <Applications>
  <Application Id="STTPOS" Executable="STTPOS.exe" EntryPoint="Windows.FullTrustApplication">
   <uap:VisualElements DisplayName="Spill The Tea Business Hub" Description="Staff point of sale for Spill The Tea"
    BackgroundColor="#500C29" Square150x150Logo="Assets\\Logo150.png" Square44x44Logo="Assets\\Logo44.png"/>
  </Application>
 </Applications>
 <Capabilities><Capability Name="internetClient"/><rescap:Capability Name="runFullTrust"/></Capabilities>
</Package>`;
}
function stage(dir, runtime, identity) {
  const xml = manifest(...identity);
  fs.cpSync(runtime,dir,{recursive:true});
  fs.renameSync(path.join(dir,'electron.exe'),path.join(dir,'STTPOS.exe'));
  fs.rmSync(path.join(dir,'resources','default_app.asar'),{force:true});
  const app = path.join(dir,'resources','app');
  fs.mkdirSync(app,{recursive:true});
  for(const file of ['main.js','preload.js'])
    fs.copyFileSync(path.join(__dirname,'../electron',file),path.join(app,file));
  fs.writeFileSync(path.join(app,'package.json'),JSON.stringify({name:'stt-pos',productName:'Spill The Tea Business Hub',version:identity[3].split('.').slice(0,3).join('.'),main:'main.js'}));
  fs.cpSync(path.join(__dirname,'Assets'),path.join(dir,'Assets'),{recursive:true});
  fs.writeFileSync(path.join(dir,'AppxManifest.xml'),xml);
}
module.exports={manifest,stage};
if(require.main===module){
  if(process.platform!=='win32'||process.arch!=='x64') throw Error('Requires x64 Windows and Windows SDK');
  const [sdk,runtime,...identity]=process.argv.slice(2);
  const work=fs.mkdtempSync(path.join(os.tmpdir(),'stt-'));
  try {
    const dir=path.join(work,'input');
    stage(dir,runtime,identity);
    const out=path.resolve('STTPOS-'+identity[3]+'-x64.msix');
    execFileSync(sdk,['pack','/d',dir,'/p',out,'/no'],{stdio:'inherit'});
    execFileSync(sdk,['unpack','/p',out,'/d',path.join(work,'verify')],{stdio:'inherit'});
    console.log('Unsigned Partner Center submission:',out);
  } finally {fs.rmSync(work,{recursive:true,force:true});}
}
