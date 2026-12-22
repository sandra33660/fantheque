// Ne récupère jamais de contenu distant. Seuls URL et identifiants sont
// extraits localement; les données publiques peuvent être ajoutées par fichier.
export function ficheDepuisLien(input,title=""){
  const candidates=String(input??"").match(/https?:\/\/[^\s<>"']+/gi)||[];
  for(const candidat of candidates){
    let u;try{u=new URL(candidat.replace(/[),.;]+$/,""));}catch{continue;}
    const host=u.hostname.toLowerCase().replace(/^www\./,"").replace(/^m\./,"");
    const seg=u.pathname.split("/").filter(Boolean);
    let src,sid,titre;
    if(host==="archiveofourown.org" && seg[0]==="works" && /^\d+$/.test(seg[1]||"")){
      src="ao3";sid=seg[1];u=new URL("https://archiveofourown.org/works/"+sid);
    }else if(host==="fanfiction.net"&&seg[0]==="s"&&/^\d+$/.test(seg[1]||"")){
      src="ffn";sid=seg[1];titre=seg[3]?.replaceAll("-"," ");u=new URL("https://www.fanfiction.net/s/"+sid+"/1/");
    }else if(host==="wattpad.com"&&(seg[0]==="story"||seg[0]==="read")&&/^\d+(?:-|$)/.test(seg[1]||"")){
      src="wp";const match=seg[1].match(/^(\d+)(?:-(.*))?$/);sid=match[1];titre=match[2]?.replaceAll("-"," ");u=new URL("https://www.wattpad.com/story/"+sid);
    }else continue;
    const plateforme={ao3:"AO3",ffn:"FFnet",wp:"Wattpad"}[src];
    return {src,sid,plateforme,lien:u.href,titre:String(title||titre||"").trim()};
  }
  return null;
}
export function partageDepuisQuery(query){
  const q=new URLSearchParams(query);
  return ficheDepuisLien([q.get("share_url"),q.get("share_text")].filter(Boolean).join(" "),q.get("share_title")||"");
}
export function itemsAO3DepuisLiens(texte){
  const urls=String(texte||"").match(/https?:\/\/[^\s<>"']+/gi)||[];
  return [...new Map(urls.map(url=>ficheDepuisLien(url)).filter(f=>f?.src==="ao3").map(f=>[f.sid,{...f,titre:f.titre||"AO3 #"+f.sid,groupes:["Favoris AO3"]}])).values()];
}
export function itemsAO3DepuisHTML(html,parser=new DOMParser()){
  const doc=parser.parseFromString(html,"text/html");
  const map=new Map();
  for(const a of doc.querySelectorAll("a[href]")){
    const href=a.getAttribute("href")||"";
    const url=href.startsWith("/works/")?"https://archiveofourown.org"+href:href;
    const item=ficheDepuisLien(url,a.textContent.trim());
    if(item?.src!=="ao3" || map.has(item.sid))continue;
    const card=a.closest("li.bookmark,li.work,li.blurb");
    const auteur=card ? [...card.querySelectorAll("a[rel=author]")].map(x=>x.textContent.trim()).join(", ") : "";
    const resume=card?.querySelector("blockquote.summary")?.textContent.trim()||"";
    const champs=card?.querySelector("dd.chapters")?.textContent.trim().match(/^(\d+)\/(\d+|\?)$/);
    const total=champs?Number(champs[1]):null;
    const tags=card?[...card.querySelectorAll("li.freeforms a.tag")].map(x=>x.textContent.trim()):[];
    const fandom=card?[...card.querySelectorAll("h5.fandoms a.tag")].map(x=>x.textContent.trim()).join(", "):"";
    map.set(item.sid,{...item,titre:item.titre||"AO3 #"+item.sid,auteur,resume,total,complete:champs?champs[1]===champs[2]:undefined,tags,fandom,groupes:["Favoris AO3"]});
  }
  return [...map.values()];
}
