import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const SUPABASE_URL = "https://wdmygqrafluvlhhqenep.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_APOGHaHFD9BC8whf9RyJzg_mYM2TPTx";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true} });
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const roleNames = {direction:"Direction",secretariat:"Secrétariat",teacher:"Enseignant",student:"Élève",parent:"Parent d'élève"};
const nav = {
 direction:[["overview","⌂","Tableau de bord"],["students","♙","Élèves"],["classes","▤","Classes"],["accounts","♧","Comptes utilisateurs"],["grades","▥","Notes"],["bulletins","▧","Bulletins"],["attendance","◷","Absences"],["announcements","◉","Annonces"],["resources","▤","Bibliothèque"]],
 secretariat:[["overview","⌂","Tableau de bord"],["students","♙","Élèves"],["classes","▤","Classes"],["bulletins","▧","Préparer les bulletins"],["attendance","◷","Absences"],["announcements","◉","Annonces"],["resources","▤","Bibliothèque"]],
 teacher:[["overview","⌂","Tableau de bord"],["classes","▤","Mes classes"],["grades","▥","Saisie des notes"],["attendance","◷","Absences"],["announcements","◉","Annonces"],["resources","▤","Ressources"]],
 student:[["overview","⌂","Tableau de bord"],["grades","▥","Mes résultats"],["bulletins","▧","Mes bulletins"],["resources","▤","Cours & bibliothèque"],["announcements","◉","Annonces"]],
 parent:[["overview","⌂","Tableau de bord"],["students","♙","Mes enfants"],["bulletins","▧","Bulletins"],["attendance","◷","Absences"],["announcements","◉","Annonces"]]
};
let currentUser=null,currentProfile=null,currentRole=null,currentView="overview";

function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function accountEmail(id){return id.trim().toUpperCase().replace(/[^A-Z0-9._-]/g,"").toLowerCase()+"@accounts.csp-le-savoir.invalid"}
function showLogin(msg){$("#appScreen").classList.add("hidden");$("#loginScreen").classList.remove("hidden");$("#loginMessage").textContent=msg||"";$("#loginMessage").classList.toggle("hidden",!msg)}
function showApp(){$("#loginScreen").classList.add("hidden");$("#appScreen").classList.remove("hidden")}
function setBusy(b){$("#loginButton").disabled=b;$("#loginButton").textContent=b?"Connexion…":"Se connecter"}

async function enterApp(user){
 currentUser=user;
 const results=await Promise.all([
  supabase.from("profiles").select("full_name,login_identifier,phone").eq("id",user.id).maybeSingle(),
  supabase.from("user_roles").select("role,is_active").eq("user_id",user.id).eq("is_active",true)
 ]);
 const profile=results[0].data,roles=results[1].data;
 if(results[0].error||results[1].error||!profile||!roles||!roles.length){await supabase.auth.signOut();showLogin("Ce compte n’est pas attribué à un espace scolaire actif. Contactez la direction.");return}
 currentProfile=profile;
 const available=roles.map(r=>r.role).filter(r=>roleNames[r]);
 if(!available.length){await supabase.auth.signOut();showLogin("Aucun rôle scolaire actif pour ce compte.");return}
 currentRole=available.includes("direction")?"direction":available[0];
 $("#userDisplay").textContent=profile.full_name||"Utilisateur";
 $("#userRole").textContent=roleNames[currentRole];
 $("#userAvatar").textContent=(profile.full_name||"U").trim().charAt(0).toUpperCase();
 showApp();renderNavigation();await renderView("overview");
}
function renderNavigation(){
 $("#navigation").innerHTML=nav[currentRole].map(x=>'<button data-view="'+x[0]+'" class="'+(currentView===x[0]?"active":"")+'"><span class="ico">'+x[1]+'</span>'+x[2]+'</button>').join("");
 $("#navigation").querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>renderView(b.dataset.view)));
}
function head(eyebrow,title,desc,action){return '<div class="page-head"><div><div class="eyebrow">'+eyebrow+'</div><h1>'+title+'</h1><p>'+desc+'</p></div>'+(action||"")+'</div>'}
function makeRow(cells){return "<tr>"+cells.map(c=>"<td>"+c+"</td>").join("")+"</tr>"}
function makeTable(headers,rows){if(!rows.length)return '<div class="empty">Aucune donnée disponible pour le moment.</div>';return '<div class="table-wrap"><table><thead><tr>'+headers.map(h=>"<th>"+h+"</th>").join("")+'</tr></thead><tbody>'+rows.join("")+"</tbody></table></div>"}
async function countRows(name){const r=await supabase.from(name).select("*",{count:"exact",head:true});return r.error?"—":(r.count||0)}

async function renderView(view){
 currentView=view;renderNavigation();
 const selected=nav[currentRole].find(x=>x[0]===view);$("#breadcrumb").textContent=selected?selected[2]:"Espace scolaire";
 const w=$("#workspace");w.innerHTML='<div class="empty">Chargement…</div>';
 if(view==="overview"){
  const counts=await Promise.all([countRows("students"),countRows("classes"),countRows("announcements"),countRows("bulletins")]);
  const first=(currentProfile.full_name||"").split(" ")[0];
  w.innerHTML=head("ESPACE "+roleNames[currentRole].toUpperCase(),"Bonjour, "+esc(first)+" ✦","Bienvenue dans votre espace scolaire.")+
  '<div class="stats"><article class="stat"><small>'+(currentRole==="direction"||currentRole==="secretariat"?"Élèves enregistrés":"Dossiers accessibles")+'</small><strong>'+counts[0]+'</strong><span>Données visibles selon vos droits</span></article><article class="stat"><small>Classes</small><strong>'+counts[1]+'</strong><span>Année scolaire</span></article><article class="stat"><small>Annonces publiées</small><strong>'+counts[2]+'</strong><span>Informations de l’établissement</span></article><article class="stat"><small>Bulletins</small><strong>'+counts[3]+'</strong><span>Selon votre autorisation</span></article></div>'+
  '<div class="grid2"><section class="panel"><div class="eyebrow">ACCÈS PERSONNEL</div><h3>Votre espace est sécurisé</h3><p>Les informations affichées dépendent de votre rôle et des dossiers auxquels votre compte est rattaché. Les droits sont contrôlés dans la base de données, pas uniquement dans l’interface.</p></section><section class="panel"><div class="eyebrow">INFORMATION</div><h3>Bienvenue au CSP Le Savoir</h3><p>Retrouvez les informations, ressources et suivis scolaires autorisés pour votre profil.</p></section></div>';
  return;
 }
 if(view==="students"){
  const [r,cr]=await Promise.all([
   supabase.from("students").select("matricule,full_name,enrollment_status,class_id,classes(name)").order("full_name").limit(250),
   supabase.from("classes").select("id,name,cycle").order("level_order")
  ]);
  const classOptions=(cr.data||[]).map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join("");
  const rows=(r.data||[]).map(s=>makeRow(["<b>"+esc(s.full_name)+"</b>",'<span class="pill">'+esc(s.matricule)+"</span>",esc(s.classes&&s.classes.name||"Non affecté"),esc(s.enrollment_status)]));
  const action=(currentRole==="direction"||currentRole==="secretariat")?'<button class="btn" id="showStudentForm">＋ Nouveau dossier</button>':"";
  w.innerHTML=head("GESTION SCOLAIRE","Élèves","Dossiers et affectations aux classes.",action)+
  '<section class="panel" id="studentFormPanel" hidden><h3>Créer un dossier élève</h3><form id="studentForm" class="form-grid"><div class="field"><label>Nom complet</label><input name="full_name" required maxlength="140"></div><div class="field"><label>Matricule unique</label><input name="matricule" required maxlength="40" placeholder="Ex. CSP2026-001"></div><div class="field"><label>Date de naissance</label><input name="birth_date" type="date"></div><div class="field"><label>Genre</label><select name="gender"><option value="">Non précisé</option><option value="M">Masculin</option><option value="F">Féminin</option><option value="autre">Autre</option></select></div><div class="field wide"><label>Classe</label><select name="class_id"><option value="">Choisir une classe (facultatif)</option>'+classOptions+'</select></div><div class="wide"><button class="btn">Enregistrer le dossier</button></div></form><div id="studentFormMessage" class="error"></div></section>'+
  '<section class="panel">'+(r.error||cr.error?'<div class="error">'+esc((r.error||cr.error).message)+'</div>':makeTable(["ÉLÈVE","MATRICULE","CLASSE","STATUT"],rows))+"</section>";
  $("#showStudentForm")?.addEventListener("click",()=>$("#studentFormPanel").hidden=!$("#studentFormPanel").hidden);
  $("#studentForm")?.addEventListener("submit",createStudent);return;
 }
 if(view==="classes"){
  const [r,yr]=await Promise.all([
   supabase.from("classes").select("id,name,cycle,section,level_order,capacity,academic_years(label)").order("level_order"),
   supabase.from("academic_years").select("id,label,is_current").eq("is_current",true).maybeSingle()
  ]);
  const cycleNames={maternelle:"Maternelle",primaire:"Primaire",college:"Collège",lycee:"Lycée"};
  const classRows=(r.data||[]).map(c=>makeRow(["<b>"+esc(c.name)+"</b>",esc(cycleNames[c.cycle]||c.cycle),esc(c.section||"—"),esc(c.capacity||"Non définie"),esc(c.academic_years&&c.academic_years.label||"—")]));
  const canManage=currentRole==="direction";
  const action=canManage?'<button class="btn" id="showClassForm">＋ Ajouter une classe</button>':"";
  w.innerHTML=head("ORGANISATION","Classes","Année scolaire active : "+esc(yr.data&&yr.data.label||"Non définie")+".",action)+
  (canManage?'<section class="panel" id="classFormPanel" hidden><h3>Créer une classe</h3><form id="classForm" class="form-grid"><div class="field"><label>Nom de la classe</label><input name="name" required maxlength="80" placeholder="Ex. 5e"></div><div class="field"><label>Cycle</label><select name="cycle" required><option value="maternelle">Maternelle</option><option value="primaire">Primaire</option><option value="college">Collège</option><option value="lycee">Lycée</option></select></div><div class="field"><label>Ordre du niveau</label><input name="level_order" type="number" min="1" max="20" required value="1"></div><div class="field"><label>Section (si applicable)</label><input name="section" maxlength="10" placeholder="A, C, D…"></div><div class="field"><label>Effectif maximal (facultatif)</label><input name="capacity" type="number" min="1"></div><div class="wide"><button class="btn">Enregistrer la classe</button></div></form><div id="classFormMessage" class="error"></div></section>':"")+
  '<section class="panel">'+(r.error?'<div class="error">'+esc(r.error.message)+'</div>':makeTable(["CLASSE","CYCLE","SECTION","CAPACITÉ","ANNÉE"],classRows))+"</section>";
  $("#showClassForm")?.addEventListener("click",()=>$("#classFormPanel").hidden=!$("#classFormPanel").hidden);
  $("#classForm")?.addEventListener("submit",createClass);
  return;
 }
 if(view==="accounts"){
  const results=await Promise.all([
   supabase.from("profiles").select("id,full_name,login_identifier,contact_email").order("full_name").limit(250),
   supabase.from("user_roles").select("user_id,role,is_active")
  ]);
  const profiles=results[0].data||[],roles=results[1].data||[];
  const rows=profiles.map(p=>{const pr=roles.filter(x=>x.user_id===p.id);const rs=pr.map(x=>(roleNames[x.role]||x.role)+(x.is_active?"":" (suspendu)")).join(", ");const active=pr.some(x=>x.is_active);return makeRow(["<b>"+esc(p.full_name)+"</b>",esc(p.login_identifier||"—"),esc(rs||"Aucun rôle"),esc(p.contact_email||"—"),'<button class="btn ghost account-action" data-action="'+(active?"suspend":"reactivate")+'" data-id="'+esc(p.id)+'">'+(active?"Suspendre":"Réactiver")+'</button> <button class="btn ghost account-action" data-action="reset_password" data-id="'+esc(p.id)+'">Réinitialiser</button>'])});
  w.innerHTML=head("ADMINISTRATION","Comptes utilisateurs","Créer les accès individuels et attribuer les profils scolaires.",'<button class="btn" id="showAccountForm">＋ Créer un compte</button>')+
  '<section class="panel" id="accountFormPanel" hidden><h3>Attribuer un compte</h3><form id="accountForm" class="form-grid"><div class="field"><label>Nom complet</label><input name="full_name" required maxlength="140"></div><div class="field"><label>Identifiant</label><input name="identifier" required maxlength="60" placeholder="Ex. CSP-ENS-001"></div><div class="field"><label>Profil</label><select name="role"><option value="student">Élève</option><option value="teacher">Enseignant</option><option value="parent">Parent</option><option value="secretariat">Secrétariat</option><option value="direction">Direction</option></select></div><div class="field"><label>Mot de passe initial</label><input name="password" type="password" minlength="10" required></div><div class="field wide"><label>Matricule(s) à rattacher (obligatoire pour élève et parent)</label><input name="matricules" placeholder="CSP2026-001, CSP2026-002"></div><div class="field wide"><label>E-mail de contact (facultatif)</label><input name="contact_email" type="email"></div><div class="wide"><div class="inline-note">Pour un élève, l’identifiant doit être exactement son matricule. Pour un parent, indiquez tous les matricules de ses enfants, séparés par des virgules.</div><button class="btn">Créer le compte sécurisé</button></div></form><div id="accountFormMessage" class="error"></div></section>'+
  '<section class="panel">'+(results[0].error||results[1].error?'<div class="error">'+esc((results[0].error||results[1].error).message)+'</div>':makeTable(["UTILISATEUR","IDENTIFIANT","PROFIL(S)","CONTACT","ACTIONS"],rows))+"</section>";
  $("#showAccountForm")?.addEventListener("click",()=>$("#accountFormPanel").hidden=!$("#accountFormPanel").hidden);
  $("#accountForm")?.addEventListener("submit",createAccount);
  w.querySelectorAll(".account-action").forEach(b=>b.addEventListener("click",()=>manageAccount(b.dataset.id,b.dataset.action)));
  return;
 }
 const configs={
  grades:{table:"grades",select:"score,student_id,assessment_id,validated_at,students(full_name,matricule),assessments(title,max_score)",headers:["ÉLÈVE","ÉVALUATION","NOTE","VALIDATION"],map:r=>[esc(r.students&&r.students.full_name||"—"),esc(r.assessments&&r.assessments.title||"—"),r.score+"/"+(r.assessments&&r.assessments.max_score||"—"),r.validated_at?'<span class="pill">Validée</span>':'<span class="pill">En attente</span>']},
  bulletins:{table:"bulletins",select:"period_label,status,overall_average,student_id,students(full_name,matricule)",headers:["ÉLÈVE","PÉRIODE","MOYENNE","STATUT"],map:r=>[esc(r.students&&r.students.full_name||"—"),esc(r.period_label),r.overall_average==null?"—":r.overall_average+"/20",'<span class="pill">'+esc(r.status)+"</span>"]},
  attendance:{table:"attendance",select:"occurred_on,status,note,student_id,students(full_name,matricule)",headers:["ÉLÈVE","DATE","STATUT","NOTE"],map:r=>[esc(r.students&&r.students.full_name||"—"),esc(r.occurred_on),esc(r.status),esc(r.note||"—")]},
  announcements:{table:"announcements",select:"title,body,audience,is_published,created_at",headers:["TITRE","PUBLIC","DATE","STATUT"],map:r=>[esc(r.title),esc(r.audience),esc(new Date(r.created_at).toLocaleDateString("fr-FR")),r.is_published?'<span class="pill">Publié</span>':"Brouillon"]},
  resources:{table:"learning_resources",select:"title,description,resource_type,is_published,created_at",headers:["RESSOURCE","TYPE","DATE","STATUT"],map:r=>[esc(r.title),esc(r.resource_type),esc(new Date(r.created_at).toLocaleDateString("fr-FR")),r.is_published?'<span class="pill">Publié</span>':"En préparation"]}
 };
 const cfg=configs[view];
 if(!cfg){w.innerHTML=head("ESPACE SCOLAIRE","Rubrique en préparation","Cette fonctionnalité sera activée après validation des règles de fonctionnement par l’établissement.")+'<section class="panel"><div class="empty">Le module est prévu dans l’architecture. Aucune donnée fictive n’est affichée.</div></section>';return}
 const r=await supabase.from(cfg.table).select(cfg.select).order("created_at",{ascending:false}).limit(150);
 const rows=(r.data||[]).map(x=>makeRow(cfg.map(x)));
 const titles={grades:"Notes et évaluations",bulletins:"Bulletins scolaires",attendance:"Absences et retards",announcements:"Annonces de l’établissement",resources:"Bibliothèque numérique"};
 w.innerHTML=head("SUIVI SCOLAIRE",titles[view],"Informations visibles selon vos autorisations.")+'<section class="panel">'+(r.error?'<div class="error">'+esc(r.error.message)+'</div>':makeTable(cfg.headers,rows))+"</section>";
}
async function manageAccount(userId,action){
 let newPassword="";
 if(action==="reset_password"){newPassword=window.prompt("Saisissez le nouveau mot de passe temporaire (10 caractères minimum) :")||"";if(newPassword.length<10){toast("Mot de passe trop court.");return}}
 else if(!window.confirm(action==="suspend"?"Suspendre ce compte et bloquer ses accès ?":"Réactiver ce compte ?"))return;
 const r=await supabase.functions.invoke("manage-school-user",{body:{user_id:userId,action:action,new_password:newPassword}});
 if(r.error||r.data&&r.data.error){toast((r.data&&r.data.error)||r.error.message);return}
 toast(r.data.message||"Opération effectuée.");await renderView("accounts");
}
async function createClass(e){
 e.preventDefault();
 if(currentRole!=="direction"){toast("Action réservée à la direction.");return}
 const f=new FormData(e.currentTarget);
 const year=await supabase.from("academic_years").select("id").eq("is_current",true).maybeSingle();
 if(year.error||!year.data){$("#classFormMessage").textContent="Aucune année scolaire active. Contactez l’administrateur.";return}
 const payload={academic_year_id:year.data.id,name:String(f.get("name")).trim(),cycle:String(f.get("cycle")),level_order:Number(f.get("level_order")),section:String(f.get("section")||"").trim()||null,capacity:f.get("capacity")?Number(f.get("capacity")):null};
 const r=await supabase.from("classes").insert(payload);
 if(r.error){$("#classFormMessage").textContent=r.error.message;return}
 toast("Classe créée.");await renderView("classes");
}
async function createStudent(e){
 e.preventDefault();const f=new FormData(e.currentTarget);
 const payload={full_name:String(f.get("full_name")).trim(),matricule:String(f.get("matricule")).trim().toUpperCase(),birth_date:f.get("birth_date")||null,gender:f.get("gender")||null,class_id:String(f.get("class_id")||"").trim()||null,created_by:currentUser.id};
 const r=await supabase.from("students").insert(payload);
 if(r.error){$("#studentFormMessage").textContent=r.error.message;return}
 toast("Dossier élève créé.");await renderView("students");
}
async function createAccount(e){
 e.preventDefault();const f=new FormData(e.currentTarget);
 const matricules=String(f.get("matricules")||"").split(",").map(x=>x.trim().toUpperCase()).filter(Boolean);
 const payload={full_name:String(f.get("full_name")).trim(),identifier:String(f.get("identifier")).trim(),role:String(f.get("role")),password:String(f.get("password")),matricules:matricules,contact_email:String(f.get("contact_email")||"").trim()};
 const r=await supabase.functions.invoke("create-school-user",{body:payload});
 if(r.error||r.data&&r.data.error){$("#accountFormMessage").textContent=(r.data&&r.data.error)||r.error.message;return}
 $("#accountFormMessage").className="success";$("#accountFormMessage").textContent="Compte créé. Identifiant : "+r.data.identifier+". Transmettez le mot de passe initial au titulaire par un canal sûr.";
 e.currentTarget.reset();toast("Compte scolaire créé.");await renderView("accounts");
}
$("#loginForm").addEventListener("submit",async e=>{
 e.preventDefault();setBusy(true);$("#loginMessage").classList.add("hidden");
 const identifier=$("#loginId").value.trim(),password=$("#loginPassword").value;
 const isEmail=identifier.includes("@");
 if(!isEmail&&!/^[A-Za-z0-9._-]{3,60}$/.test(identifier)){showLogin("Identifiant invalide. Vérifiez le matricule ou l’identifiant fourni.");setBusy(false);return}
 const r=await supabase.auth.signInWithPassword({email:isEmail?identifier:accountEmail(identifier),password:password});
 if(r.error){showLogin("Connexion impossible. Vérifiez votre identifiant et votre mot de passe.");setBusy(false);return}
 await enterApp(r.data.user);setBusy(false);
});
$("#logoutButton").addEventListener("click",async()=>{await supabase.auth.signOut();currentUser=null;currentProfile=null;currentRole=null;showLogin("Vous êtes déconnecté.")});
supabase.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"){showLogin()}});
if("serviceWorker" in navigator&&location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))}
(async()=>{const r=await supabase.auth.getSession();if(r.data.session)await enterApp(r.data.session.user);else showLogin()})();
