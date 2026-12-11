export const CATALOG_VERSION='2026-12-11';
export const CITIES=Object.freeze([
  {id:'nyc',name:'New York City',short:'NYC',region:'New York',coverage:'All five boroughs',center:[40.73,-73.98],labels:[[40.79,-73.965,'MANHATTAN'],[40.675,-73.943,'BROOKLYN'],[40.753,-73.856,'QUEENS'],[40.851,-73.889,'THE BRONX'],[40.62,-74.096,'STATEN ISLAND']]},
  {id:'boston',name:'Boston',short:'Boston',region:'Massachusetts',coverage:'Boston, Cambridge, Somerville & Brookline',center:[42.355,-71.085],labels:[[42.372,-71.125,'CAMBRIDGE'],[42.39,-71.099,'SOMERVILLE'],[42.332,-71.135,'BROOKLINE'],[42.357,-71.06,'BOSTON'],[42.337,-71.047,'SOUTH BOSTON'],[42.314,-71.065,'DORCHESTER'],[42.377,-71.065,'CHARLESTOWN']]},
  {id:'chicago',name:'Chicago',short:'Chicago',region:'Illinois',coverage:'Chicago city neighborhoods',center:[41.89,-87.66],labels:[[41.881,-87.63,'THE LOOP'],[41.921,-87.65,'LINCOLN PARK'],[41.936,-87.662,'LAKEVIEW'],[41.909,-87.677,'WICKER PARK'],[41.884,-87.66,'WEST LOOP'],[41.794,-87.593,'HYDE PARK']]},
  {id:'la',name:'Los Angeles',short:'Los Angeles',region:'California',coverage:'LA and nearby Westside neighborhoods',center:[34.065,-118.33],labels:[[34.046,-118.25,'DOWNTOWN'],[34.102,-118.326,'HOLLYWOOD'],[34.086,-118.276,'SILVER LAKE'],[34.09,-118.372,'WEST HOLLYWOOD'],[34.023,-118.481,'SANTA MONICA'],[33.991,-118.462,'VENICE']]},
  {id:'sf',name:'San Francisco',short:'San Francisco',region:'California',coverage:'San Francisco',center:[37.765,-122.435],labels:[[37.76,-122.42,'THE MISSION'],[37.76,-122.435,'CASTRO'],[37.779,-122.421,'HAYES VALLEY'],[37.8,-122.41,'NORTH BEACH'],[37.781,-122.475,'RICHMOND'],[37.753,-122.48,'SUNSET']]},
  {id:'dc',name:'Washington, DC',short:'DC',region:'District of Columbia',coverage:'Washington, DC',center:[38.91,-77.025],labels:[[38.918,-77.043,'ADAMS MORGAN'],[38.909,-77.043,'DUPONT CIRCLE'],[38.914,-77.025,'U STREET'],[38.885,-76.998,'CAPITOL HILL'],[38.908,-77.065,'GEORGETOWN'],[38.876,-77.002,'NAVY YARD']]},
  {id:'seattle',name:'Seattle',short:'Seattle',region:'Washington',coverage:'Seattle neighborhoods',center:[47.635,-122.335],labels:[[47.61,-122.335,'DOWNTOWN'],[47.624,-122.318,'CAPITOL HILL'],[47.669,-122.383,'BALLARD'],[47.651,-122.35,'FREMONT'],[47.595,-122.325,'CHINATOWN–ID'],[47.564,-122.385,'WEST SEATTLE']]},
  {id:'austin',name:'Austin',short:'Austin',region:'Texas',coverage:'Austin neighborhoods',center:[30.28,-97.74],labels:[[30.268,-97.745,'DOWNTOWN'],[30.252,-97.749,'SOUTH CONGRESS'],[30.268,-97.723,'EAST AUSTIN'],[30.304,-97.736,'NORTH LOOP'],[30.26,-97.739,'RAINEY STREET'],[30.325,-97.74,'BRENTWOOD']]}
]);
export const cityById=id=>CITIES.find(city=>city.id===id);
export const normalizeCity=id=>cityById(id)?id:'nyc';
export const normalizeMode=mode=>mode==='mixed'?'mixed':'bars';
export function playURL(href,city,mode='bars'){
  const url=new URL(href);url.search='';url.hash='';
  // Shared modules live beside the main build, with the experiment under /test/.
  url.pathname=url.pathname.replace(/(?:test\/)?(?:index\.html)?$/,'');
  if(!url.pathname.endsWith('/'))url.pathname+='/';
  if(normalizeMode(mode)==='mixed')url.pathname+='test/';
  url.searchParams.set('city',normalizeCity(city));return url.href;
}
