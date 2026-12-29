export const patch={
  outcome:'change',title:'Plant telemetry',question:'',direction:'LR',kind:'ot',
  putNodes:[{id:'hist',type:'store',label:'Historian',technology:'SQL',detail:'',parent:'',notes:null}],
  putEdges:[{id:'save',source:'bus',target:'hist',type:'event',label:'MQTT',protocol:''}],
  removeNodes:[],removeEdges:[],assumptions:[]
}
