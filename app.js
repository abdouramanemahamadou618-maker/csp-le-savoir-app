import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const SUPABASE_URL = "https://wdmygqrafluvlhhqenep.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_APOGHaHFD9BC8whf9RyJzg_mYM2TPTx";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true} });
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const roleNames = {direction:"Direction",secretariat:"Secrétariat",teacher:"Enseignant",student:"Élève",parent:"Parent d'élève"};
const nav = {
 direction:[["overview","⌂","Tableau de bord"],["students","♙","Élèves"],["classes","▤","Classes"],["academic_setup","▦","Matières & enseignants"],["accounts","♧","Comptes utilisateurs"],["grades","▥","Notes"],["bulletins","▧","Bulletins"],["attendance","◷","Absences"],["announcements","◉","Annonces"],["resources","▤","Bibliothèque"]],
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
 $("#mobileDock")?.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>renderView(b.dataset.view)));
}
function head(eyebrow,title,desc,action){return '<div class="page-head"><div><div class="eyebrow">'+eyebrow+'</div><h1>'+title+'</h1><p>'+desc+'</p></div>'+(action||"")+'</div>'}
function makeRow(cells){return "<tr>"+cells.map(c=>"<td>"+c+"</td>").join("")+"</tr>"}
function makeTable(headers,rows){if(!rows.length)return '<div class="empty">Aucune donnée disponible pour le moment.</div>';return '<div class="table-wrap"><table><thead><tr>'+headers.map(h=>"<th>"+h+"</th>").join("")+'</tr></thead><tbody>'+rows.join("")+"</tbody></table></div>"}
async function countRows(name){const r=await supabase.from(name).select("*",{count:"exact",head:true});return r.error?"—":(r.count||0)}

async function renderView(view){
 currentView=view;renderNavigation();
 $("#mobileDock")?.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
 const selected=nav[currentRole].find(x=>x[0]===view);$("#breadcrumb").textContent=selected?selected[2]:"Espace scolaire";
 const w=$("#workspace");w.innerHTML='<div class="empty">Chargement…</div>';
 if(view==="overview"){
  const counts=await Promise.all([countRows("students"),countRows("classes"),countRows("announcements"),countRows("bulletins")]);
  const first=(currentProfile.full_name||"").split(" ")[0];
  const roleLabel=roleNames[currentRole]||"Utilisateur";
  w.innerHTML=
  '<section class="welcome-hero"><div class="hero-kicker">COMPLEXE SCOLAIRE PRIVÉ · NIAMEY</div><h1>Construisez votre avenir<br>au CSP Le Savoir</h1><p>Un espace numérique pour apprendre, suivre sa scolarité et rester connecté à la communauté éducative.</p><div class="hero-actions"><button class="hero-primary" data-go="profile">Mon espace <span>→</span></button><button class="hero-secondary" data-go="classes">Nos classes</button></div><div class="hero-orbit"></div></section>'+
  '<button class="welcome-card" data-go="profile"><span class="welcome-icon">♙</span><span class="welcome-copy"><b>Bonjour, '+esc(first)+'</b><small>'+esc(roleLabel)+' · Scolarité, notes, absences et informations</small></span><span class="welcome-arrow">→</span></button>'+
  '<div class="section-title"><i></i><h2>Le CSP Le Savoir en chiffres</h2></div>'+
  '<div class="stats dashboard-stats"><article class="stat stat-primary"><span class="stat-symbol">♙</span><strong>'+counts[0]+'</strong><small>élèves enregistrés</small></article><article class="stat stat-gold"><span class="stat-symbol">▤</span><strong>'+counts[1]+'</strong><small>classes organisées</small></article><article class="stat"><span class="stat-symbol">◉</span><strong>'+counts[2]+'</strong><small>annonces publiées</small></article><article class="stat"><span class="stat-symbol">▧</span><strong>'+counts[3]+'</strong><small>bulletins enregistrés</small></article></div>'+
  '<div class="dashboard-shortcuts"><button data-go="classes"><span>▤</span><b>Classes</b><small>Cycles et niveaux</small></button><button data-go="announcements"><span>◉</span><b>Actualités</b><small>Informations scolaires</small></button><button data-go="resources"><span>▧</span><b>Bibliothèque</b><small>Ressources pédagogiques</small></button></div>';
  w.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>renderView(b.dataset.go)));
  return;
 }
 if(view==="profile"){
  w.innerHTML=head("MON ESPACE","Mon profil","Informations du compte connecté.")+
   '<section class="profile-card"><div class="profile-avatar">'+esc((currentProfile.full_name||"U").trim().charAt(0).toUpperCase())+'</div><h2>'+esc(currentProfile.full_name||"Utilisateur")+'</h2><p>'+esc(roleNames[currentRole]||"Compte scolaire")+'</p><div class="profile-detail"><span>Identifiant</span><b>'+esc(currentProfile.login_identifier||"—")+'</b></div><div class="profile-detail"><span>Contact</span><b>'+esc(currentProfile.phone||"Non renseigné")+'</b></div><button class="btn ghost" id="profileLogout">Se déconnecter</button></section>';
  $("#profileLogout").addEventListener("click",async()=>{await supabase.auth.signOut();currentUser=null;currentProfile=null;currentRole=null;showLogin("Vous êtes déconnecté.")});
  return;
 }
 if(view==="contact"){
  w.innerHTML=head("NOUS CONTACTER","Contact & assistance","Le secrétariat du CSP Le Savoir peut vous accompagner.")+
   '<section class="profile-card contact-card"><div class="contact-symbol">✉</div><h2>Besoin d’aide ?</h2><p>Pour toute question concernant les inscriptions, les comptes, les notes ou le suivi scolaire, adressez-vous directement au secrétariat de l’établissement.</p><div class="inline-note">Les coordonnées téléphoniques et électroniques de l’établissement seront affichées ici dès qu’elles auront été confirmées.</div></section>';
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
  let classData=r.data||[];if(currentRole==="teacher"){const a=await supabase.from("teacher_assignments").select("class_id").eq("teacher_user_id",currentUser.id);const ids=[...new Set((a.data||[]).map(x=>x.class_id))];classData=classData.filter(c=>ids.includes(c.id));}const classRows=classData.map(c=>makeRow(["<b>"+esc(c.name)+"</b>",esc(cycleNames[c.cycle]||c.cycle),esc(c.section||"—"),esc(c.capacity||"Non définie"),esc(c.academic_years&&c.academic_years.label||"—")]));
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
 if(view==="academic_setup"){
  const [yr,cl,sub,prof,roles,assign]=await Promise.all([
   supabase.from("academic_years").select("id,label").eq("is_current",true).maybeSingle(),
   supabase.from("classes").select("id,name").order("level_order"),
   supabase.from("subjects").select("id,name,short_code,default_coefficient").order("name"),
   supabase.from("profiles").select("id,full_name").order("full_name"),
   supabase.from("user_roles").select("user_id").eq("role","teacher").eq("is_active",true),
   supabase.from("teacher_assignments").select("id,teacher_user_id,class_id,subject_id,classes(name),subjects(name)").order("created_at",{ascending:false})
  ]);
  const teacherIds=new Set((roles.data||[]).map(x=>x.user_id)),teachers=(prof.data||[]).filter(x=>teacherIds.has(x.id));
  w.innerHTML=head("PARAMÉTRAGE PÉDAGOGIQUE","Matières & enseignants","Année active : "+esc(yr.data&&yr.data.label||"non définie")+". Configurez les matières puis attribuez les enseignants aux classes.")+
   '<div class="grid2"><section class="panel"><h3>Ajouter une matière</h3><form id="subjectForm"><div class="field"><label>Nom de la matière</label><input name="name" required maxlength="100" placeholder="Ex. Mathématiques"></div><div class="field"><label>Code (facultatif)</label><input name="short_code" maxlength="20" placeholder="MATH"></div><div class="field"><label>Coefficient indicatif (facultatif)</label><input name="default_coefficient" type="number" min="0.1" step="0.1" placeholder="À confirmer par la direction"></div><button class="btn">Ajouter la matière</button><div id="subjectMessage" class="error"></div></form></section><section class="panel"><h3>Attribuer un enseignant</h3><form id="assignmentForm"><div class="field"><label>Enseignant</label><select name="teacher_user_id" required><option value="">Choisir</option>'+teachers.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.full_name)+'</option>').join("")+'</select></div><div class="field"><label>Classe</label><select name="class_id" required><option value="">Choisir</option>'+((cl.data||[]).map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join(""))+'</select></div><div class="field"><label>Matière</label><select name="subject_id" required><option value="">Choisir</option>'+((sub.data||[]).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join(""))+'</select></div><button class="btn">Enregistrer l’affectation</button><div id="assignmentMessage" class="error"></div></form></section></div>'+
   '<section class="panel"><h3>Matières enregistrées</h3>'+(sub.error?'<div class="error">'+esc(sub.error.message)+'</div>':makeTable(["MATIÈRE","CODE","COEFFICIENT INDICATIF"],(sub.data||[]).map(x=>makeRow([esc(x.name),esc(x.short_code||"—"),esc(x.default_coefficient||"À définir")]))))+'</section>'+
   '<section class="panel"><h3>Affectations des enseignants</h3>'+(assign.error?'<div class="error">'+esc(assign.error.message)+'</div>':makeTable(["ENSEIGNANT","CLASSE","MATIÈRE"],(assign.data||[]).map(x=>makeRow([esc((prof.data||[]).find(p=>p.id===x.teacher_user_id)?.full_name||"Enseignant"),esc(x.classes&&x.classes.name||"—"),esc(x.subjects&&x.subjects.name||"—")]))))+'</section>';
  $('#subjectForm').addEventListener("submit",async ev=>{
   ev.preventDefault();const fd=new FormData(ev.currentTarget),payload={name:String(fd.get("name")).trim(),short_code:String(fd.get("short_code")||"").trim().toUpperCase()||null,default_coefficient:fd.get("default_coefficient")?Number(fd.get("default_coefficient")):null};
   const r=await supabase.from("subjects").insert(payload);if(r.error){$('#subjectMessage').textContent=r.error.message;return}toast("Matière ajoutée.");await renderView("academic_setup");
  });
  $('#assignmentForm').addEventListener("submit",async ev=>{
   ev.preventDefault();if(!yr.data){$('#assignmentMessage').textContent="Aucune année scolaire active.";return}
   const fd=new FormData(ev.currentTarget),payload={teacher_user_id:String(fd.get("teacher_user_id")),class_id:String(fd.get("class_id")),subject_id:String(fd.get("subject_id")),academic_year_id:yr.data.id,created_by:currentUser.id};
   const r=await supabase.from("teacher_assignments").insert(payload);if(r.error){$('#assignmentMessage').textContent=r.error.message;return}toast("Affectation enregistrée.");await renderView("academic_setup");
  });
  return;
 }
 if(view==="grades"){
  const ar=await supabase.from("teacher_assignments").select("id,teacher_user_id,class_id,subject_id,classes(name),subjects(name)").order("created_at",{ascending:false});
  let assignments=(ar.data||[]);
  if(currentRole==="teacher") assignments=assignments.filter(a=>a.teacher_user_id===currentUser.id);
  const opts=assignments.map(a=>'<option value="'+esc(a.id)+'">'+esc((a.classes&&a.classes.name||"Classe")+" · "+(a.subjects&&a.subjects.name||"Matière"))+'</option>').join("");
  const canCreate=["direction","teacher"].includes(currentRole);
  w.innerHTML=head("ÉVALUATIONS","Notes et évaluations","Créez une évaluation puis saisissez les notes des élèves.")+
   (canCreate?'<section class="panel"><h3>Nouvelle évaluation</h3><form id="assessmentForm" class="form-grid"><div class="field wide"><label>Classe et matière</label><select name="assignment_id" required><option value="">Choisir une affectation</option>'+opts+'</select></div><div class="field"><label>Intitulé</label><input name="title" required maxlength="120" placeholder="Ex. Devoir n°1"></div><div class="field"><label>Type</label><select name="assessment_type"><option value="devoir">Devoir</option><option value="composition">Composition</option><option value="oral">Oral</option><option value="pratique">Pratique</option><option value="autre">Autre</option></select></div><div class="field"><label>Note maximale</label><input name="max_score" type="number" min="0.5" step="0.5" value="20" required></div><div class="field"><label>Date</label><input name="held_on" type="date"></div><div class="field"><label>Période (facultatif)</label><input name="term" placeholder="Ex. Trimestre 1"></div><div class="wide"><button class="btn">Créer l’évaluation</button></div></form><div id="assessmentMessage" class="error"></div></section>':"")+
   '<section class="panel"><h3>Saisie des notes</h3><div class="field"><label>Évaluation</label><select id="gradeAssessment"><option value="">Choisir une évaluation</option></select></div><div id="gradeEntryArea" class="empty">Choisissez une évaluation pour afficher les élèves concernés.</div></section>'+
   '<section class="panel"><h3>Notes enregistrées</h3><div id="gradeHistory" class="empty">Chargement…</div></section>';
  const assignmentSelect=$('#assessmentForm select[name="assignment_id"]');
  const assessmentSelect=$('#gradeAssessment');
  async function loadGradeTargets(assignmentId){
   const a=assignments.find(x=>x.id===assignmentId);
   assessmentSelect.innerHTML='<option value="">Chargement…</option>';
   $('#gradeEntryArea').innerHTML='<div class="empty">Chargement des élèves…</div>';
   if(!a){assessmentSelect.innerHTML='<option value="">Choisir une évaluation</option>';$('#gradeEntryArea').textContent="Choisissez une évaluation.";return}
   const [ass,students]=await Promise.all([
    supabase.from("assessments").select("id,title,max_score").eq("teacher_assignment_id",assignmentId).order("created_at",{ascending:false}),
    supabase.from("students").select("id,full_name,matricule").eq("class_id",a.class_id).eq("enrollment_status","active").order("full_name")
   ]);
   if(ass.error||students.error){$('#gradeEntryArea').innerHTML='<div class="error">'+esc((ass.error||students.error).message)+'</div>';return}
   assessmentSelect.innerHTML='<option value="">Choisir une évaluation</option>'+(ass.data||[]).map(x=>'<option value="'+esc(x.id)+'" data-max="'+esc(x.max_score)+'">'+esc(x.title)+' · /'+esc(x.max_score)+'</option>').join("");
   $('#gradeEntryArea').dataset.students=JSON.stringify(students.data||[]);
   $('#gradeEntryArea').innerHTML=(students.data||[]).length?'<div class="empty">Sélectionnez une évaluation ci-dessus.</div>':'<div class="empty">Aucun élève actif dans cette classe.</div>';
  }
  assignmentSelect?.addEventListener("change",e=>loadGradeTargets(e.target.value));
  if(assignmentSelect&&assignmentSelect.value) await loadGradeTargets(assignmentSelect.value);
  assessmentSelect.addEventListener("change",()=>{
   const opt=assessmentSelect.selectedOptions[0],max=Number(opt&&opt.dataset.max||20),students=JSON.parse($('#gradeEntryArea').dataset.students||"[]");
   if(!assessmentSelect.value||!students.length){$('#gradeEntryArea').innerHTML='<div class="empty">Choisissez une évaluation et vérifiez la classe.</div>';return}
   $('#gradeEntryArea').innerHTML='<form id="gradeForm"><div class="table-wrap"><table><thead><tr><th>ÉLÈVE</th><th>MATRICULE</th><th>NOTE / '+esc(max)+'</th><th>COMMENTAIRE</th></tr></thead><tbody>'+students.map(s=>'<tr><td>'+esc(s.full_name)+'</td><td>'+esc(s.matricule)+'</td><td><input type="number" name="score_'+esc(s.id)+'" min="0" max="'+max+'" step="0.01" required style="width:90px;padding:8px;border:1px solid var(--line);border-radius:7px"></td><td><input name="comment_'+esc(s.id)+'" maxlength="240" placeholder="Facultatif" style="width:150px;padding:8px;border:1px solid var(--line);border-radius:7px"></td></tr>').join("")+'</tbody></table></div><p class="inline-note">La saisie enregistre les notes non validées. La direction conserve le contrôle de validation.</p><button class="btn">Enregistrer toutes les notes</button><div id="gradeMessage" class="error"></div></form>';
   $('#gradeForm').addEventListener("submit",async ev=>{
    ev.preventDefault();const fd=new FormData(ev.currentTarget),payload=[];
    for(const s of students){const raw=fd.get("score_"+s.id);if(raw===""||raw==null)continue;const score=Number(raw);if(!Number.isFinite(score)||score<0||score>max){$('#gradeMessage').textContent="Une note dépasse la note maximale autorisée.";return}payload.push({assessment_id:assessmentSelect.value,student_id:s.id,score,teacher_comment:String(fd.get("comment_"+s.id)||"").trim()||null,entered_by:currentUser.id})}
    if(!payload.length){$('#gradeMessage').textContent="Saisissez au moins une note.";return}
    const save=await supabase.from("grades").upsert(payload,{onConflict:"assessment_id,student_id"});
    if(save.error){$('#gradeMessage').textContent=save.error.message;return}
    toast("Notes enregistrées.");await renderView("grades");
   });
  });
  $('#assessmentForm')?.addEventListener("submit",async ev=>{
   ev.preventDefault();const fd=new FormData(ev.currentTarget);
   const payload={teacher_assignment_id:String(fd.get("assignment_id")),title:String(fd.get("title")).trim(),assessment_type:String(fd.get("assessment_type")),max_score:Number(fd.get("max_score")),held_on:fd.get("held_on")||null,term:String(fd.get("term")||"").trim()||null,created_by:currentUser.id,is_published:false};
   const save=await supabase.from("assessments").insert(payload);
   if(save.error){$('#assessmentMessage').textContent=save.error.message;return}
   toast("Évaluation créée.");await renderView("grades");
  });
  const history=await supabase.from("grades").select("score,validated_at,students(full_name,matricule),assessments(title,max_score,teacher_assignment_id)").order("created_at",{ascending:false}).limit(100);
  $('#gradeHistory').innerHTML=history.error?'<div class="error">'+esc(history.error.message)+'</div>':makeTable(["ÉLÈVE","ÉVALUATION","NOTE","ÉTAT"],(history.data||[]).map(g=>makeRow([esc(g.students&&g.students.full_name||"—"),esc(g.assessments&&g.assessments.title||"—"),esc(g.score)+"/"+esc(g.assessments&&g.assessments.max_score||"—"),g.validated_at?"Validée":"En attente"])));
  if(currentRole==="direction"){
   const pending=await supabase.from("assessments").select("id,title,teacher_assignment_id,teacher_assignments(classes(name),subjects(name))").eq("is_published",false).order("created_at",{ascending:false});
   $("#gradeHistory").insertAdjacentHTML("beforebegin",'<section class="panel"><h3>Validation des notes</h3><p>Les notes restent privées pour les élèves et les parents jusqu’à leur validation par la direction.</p><div class="field"><label>Évaluation à valider</label><select id="validateAssessment"><option value="">Choisir</option>'+(pending.data||[]).map(a=>'<option value="'+esc(a.id)+'">'+esc(a.title)+' · '+esc(a.teacher_assignments&&a.teacher_assignments.classes&&a.teacher_assignments.classes.name||"Classe")+" · "+esc(a.teacher_assignments&&a.teacher_assignments.subjects&&a.teacher_assignments.subjects.name||"Matière")+'</option>').join("")+'</select></div><button class="btn" id="validateGrades">Valider et publier les notes</button><div id="validateMessage" class="error"></div></section>');
   $("#validateGrades").addEventListener("click",async()=>{const id=$("#validateAssessment").value;if(!id){$("#validateMessage").textContent="Choisissez une évaluation.";return}if(!confirm("Confirmer la validation et la publication des notes de cette évaluation ?"))return;const now=new Date().toISOString();const g=await supabase.from("grades").update({validated_by:currentUser.id,validated_at:now}).eq("assessment_id",id).is("validated_at",null);if(g.error){$("#validateMessage").textContent=g.error.message;return}const a=await supabase.from("assessments").update({is_published:true}).eq("id",id);if(a.error){$("#validateMessage").textContent=a.error.message;return}toast("Notes validées et publiées.");await renderView("grades")});
  }
  return;
 }
 if(view==="attendance"){
  const [cr,ar]=await Promise.all([supabase.from("classes").select("id,name").order("level_order"),supabase.from("teacher_assignments").select("class_id,teacher_user_id,classes(id,name)")]);
  let classes=cr.data||[];
  if(currentRole==="teacher"){const ids=[...new Set((ar.data||[]).filter(a=>a.teacher_user_id===currentUser.id).map(a=>a.class_id))];classes=classes.filter(c=>ids.includes(c.id))}
  const canRecord=["direction","secretariat","teacher"].includes(currentRole);
  w.innerHTML=head("SUIVI QUOTIDIEN","Absences et retards","Consultez l’historique ou enregistrez la présence d’une classe.")+
   (canRecord?'<section class="panel"><h3>Faire l’appel</h3><form id="attendanceForm"><div class="form-grid"><div class="field"><label>Classe</label><select id="attendanceClass" name="class_id" required><option value="">Choisir une classe</option>'+classes.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join("")+'</select></div><div class="field"><label>Date</label><input name="occurred_on" type="date" value="'+new Date().toLocaleDateString("en-CA")+'" required></div></div><div id="attendanceStudents" class="empty">Choisissez une classe pour afficher la liste des élèves.</div><button class="btn" id="saveAttendance" disabled>Enregistrer l’appel</button><div id="attendanceMessage" class="error"></div></form></section>':"")+
   '<section class="panel"><h3>Historique des présences</h3><div id="attendanceHistory" class="empty">Chargement…</div></section>';
  $('#attendanceClass')?.addEventListener("change",async ev=>{
   const id=ev.target.value;$('#attendanceStudents').innerHTML='<div class="empty">Chargement…</div>';$('#saveAttendance').disabled=true;
   if(!id){$('#attendanceStudents').textContent="Choisissez une classe.";return}
   const s=await supabase.from("students").select("id,full_name,matricule").eq("class_id",id).eq("enrollment_status","active").order("full_name");
   if(s.error){$('#attendanceStudents').innerHTML='<div class="error">'+esc(s.error.message)+'</div>';return}
   if(!(s.data||[]).length){$('#attendanceStudents').innerHTML='<div class="empty">Aucun élève actif dans cette classe.</div>';return}
   $('#attendanceStudents').innerHTML='<div class="table-wrap"><table><thead><tr><th>ÉLÈVE</th><th>MATRICULE</th><th>PRÉSENCE</th><th>OBSERVATION</th></tr></thead><tbody>'+s.data.map(x=>'<tr><td>'+esc(x.full_name)+'</td><td>'+esc(x.matricule)+'</td><td><select name="status_'+esc(x.id)+'"><option value="present">Présent</option><option value="absent">Absent</option><option value="late">En retard</option><option value="excused">Absence justifiée</option></select></td><td><input name="note_'+esc(x.id)+'" maxlength="180" placeholder="Facultatif"></td></tr>').join("")+'</tbody></table></div>';
   $('#attendanceStudents').dataset.students=JSON.stringify(s.data);$('#saveAttendance').disabled=false;
  });
  $('#attendanceForm')?.addEventListener("submit",async ev=>{
   ev.preventDefault();const fd=new FormData(ev.currentTarget),students=JSON.parse($('#attendanceStudents').dataset.students||"[]");
   if(!students.length)return;
   const rows=students.map(s=>({student_id:s.id,class_id:String(fd.get("class_id")),recorded_by:currentUser.id,occurred_on:String(fd.get("occurred_on")),status:String(fd.get("status_"+s.id)||"present"),note:String(fd.get("note_"+s.id)||"").trim()||null}));
   const save=await supabase.from("attendance").insert(rows);
   if(save.error){$('#attendanceMessage').textContent=save.error.message+" Vérifiez si l’appel de cette date a déjà été enregistré.";return}
   toast("Appel enregistré.");await renderView("attendance");
  });
  const h=await supabase.from("attendance").select("occurred_on,status,note,students(full_name,matricule),classes(name)").order("occurred_on",{ascending:false}).limit(150);
  $('#attendanceHistory').innerHTML=h.error?'<div class="error">'+esc(h.error.message)+'</div>':makeTable(["DATE","ÉLÈVE","CLASSE","STATUT","OBSERVATION"],(h.data||[]).map(x=>makeRow([esc(x.occurred_on),esc(x.students&&x.students.full_name||"—"),esc(x.classes&&x.classes.name||"—"),esc(({present:"Présent",absent:"Absent",late:"En retard",excused:"Justifié"})[x.status]||x.status),esc(x.note||"—")])));
  return;
 }
 if(view==="announcements"){
  const canPublish=["direction","secretariat"].includes(currentRole);
  const q=await supabase.from("announcements").select("id,title,body,audience,is_published,published_at,created_at").order("created_at",{ascending:false}).limit(150);
  let rows=q.data||[];
  if(currentRole==="student")rows=rows.filter(x=>x.audience==="all"||x.audience==="students");
  if(currentRole==="parent")rows=rows.filter(x=>x.audience==="all"||x.audience==="parents");
  if(currentRole==="teacher")rows=rows.filter(x=>x.audience==="all"||x.audience==="teachers");
  w.innerHTML=head("COMMUNICATION","Annonces de l’établissement","Les informations publiées par l’administration.")+
   (canPublish?'<section class="panel"><h3>Rédiger une annonce</h3><form id="announcementForm" class="form-grid"><div class="field wide"><label>Titre</label><input name="title" required maxlength="160"></div><div class="field wide"><label>Message</label><textarea name="body" rows="4" required maxlength="5000"></textarea></div><div class="field"><label>Destinataires</label><select name="audience"><option value="all">Tout le monde</option><option value="parents">Parents</option><option value="students">Élèves</option><option value="teachers">Enseignants</option><option value="staff">Personnel</option></select></div><div class="field"><label>Publication</label><select name="publish"><option value="yes">Publier maintenant</option><option value="no">Enregistrer en brouillon</option></select></div><div class="wide"><button class="btn">Enregistrer l’annonce</button></div></form><div id="announcementMessage" class="error"></div></section>':"")+
   '<section class="panel"><h3>Historique des annonces</h3>'+(q.error?'<div class="error">'+esc(q.error.message)+'</div>':rows.length?rows.map(x=>'<article style="padding:14px 0;border-bottom:1px solid var(--line)"><div class="toolbar"><b>'+esc(x.title)+'</b><span class="pill">'+(x.is_published?"Publié":"Brouillon")+'</span><span class="pill">'+esc(x.audience)+'</span></div><p>'+esc(x.body)+'</p><small style="color:var(--muted)">'+new Date(x.created_at).toLocaleString("fr-FR")+'</small></article>').join(""):'<div class="empty">Aucune annonce disponible.</div>')+'</section>';
  $('#announcementForm')?.addEventListener("submit",async ev=>{
   ev.preventDefault();const fd=new FormData(ev.currentTarget),publish=fd.get("publish")==="yes";
   const save=await supabase.from("announcements").insert({title:String(fd.get("title")).trim(),body:String(fd.get("body")).trim(),audience:String(fd.get("audience")),is_published:publish,published_at:publish?new Date().toISOString():null,created_by:currentUser.id});
   if(save.error){$('#announcementMessage').textContent=save.error.message;return}
   toast(publish?"Annonce publiée.":"Brouillon enregistré.");await renderView("announcements");
  });
  return;
 }
 if(view==="resources"){
  const canAdd=["direction","secretariat","teacher"].includes(currentRole);
  const q=await supabase.from("learning_resources").select("id,title,description,resource_type,external_url,class_id,is_published,created_at,classes(name),subjects(name)").order("created_at",{ascending:false}).limit(150);
  const rows=q.data||[];
  w.innerHTML=head("APPRENTISSAGE","Bibliothèque numérique","Partagez des cours, documents, vidéos et liens pédagogiques.")+
   (canAdd?'<section class="panel"><h3>Ajouter une ressource</h3><form id="resourceForm" class="form-grid"><div class="field"><label>Titre</label><input name="title" required maxlength="160"></div><div class="field"><label>Type</label><select name="resource_type"><option value="pdf">PDF</option><option value="document">Document</option><option value="video">Vidéo</option><option value="link">Lien</option><option value="quiz">Quiz</option><option value="other">Autre</option></select></div><div class="field wide"><label>Description</label><textarea name="description" rows="2" maxlength="1200"></textarea></div><div class="field wide"><label>Lien de la ressource (URL)</label><input name="external_url" type="url" required placeholder="https://…"></div><div class="field"><label>Classe (facultatif)</label><select name="class_id"><option value="">Toutes les classes</option>'+((await supabase.from("classes").select("id,name").order("level_order")).data||[]).map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join("")+'</select></div><div class="field"><label>Publication</label><select name="publish"><option value="yes">Publier maintenant</option><option value="no">Garder en préparation</option></select></div><div class="wide"><button class="btn">Enregistrer la ressource</button></div></form><div id="resourceMessage" class="error"></div></section>':"")+
   '<section class="panel"><h3>Ressources disponibles</h3>'+(q.error?'<div class="error">'+esc(q.error.message)+'</div>':rows.length?rows.filter(x=>currentRole==="direction"||currentRole==="secretariat"||currentRole==="teacher"||x.is_published).map(x=>'<article style="padding:13px 0;border-bottom:1px solid var(--line)"><div class="toolbar"><b>'+esc(x.title)+'</b><span class="pill">'+esc(x.resource_type)+'</span>'+(x.is_published?'<span class="pill">Publié</span>':'<span class="pill">En préparation</span>')+'</div><p>'+esc(x.description||"")+'</p><small style="color:var(--muted)">'+esc(x.classes&&x.classes.name||"Toutes les classes")+(x.subjects&&x.subjects.name?" · "+esc(x.subjects.name):"")+'</small><p><a href="'+esc(x.external_url||"#")+'" target="_blank" rel="noopener">Ouvrir la ressource ↗</a></p></article>').join(""):'<div class="empty">Aucune ressource disponible pour le moment.</div>')+'</section>';
  $('#resourceForm')?.addEventListener("submit",async ev=>{
   ev.preventDefault();const fd=new FormData(ev.currentTarget),publish=fd.get("publish")==="yes";
   const url=String(fd.get("external_url")||"").trim();try{new URL(url)}catch{$('#resourceMessage').textContent="Adresse URL invalide.";return}
   const save=await supabase.from("learning_resources").insert({title:String(fd.get("title")).trim(),description:String(fd.get("description")||"").trim()||null,resource_type:String(fd.get("resource_type")),external_url:url,class_id:String(fd.get("class_id")||"")||null,is_published:publish,uploaded_by:currentUser.id});
   if(save.error){$('#resourceMessage').textContent=save.error.message;return}
   toast("Ressource enregistrée.");await renderView("resources");
  });
  return;
 }
 if(view==="bulletins"){
  const [q,yr]=await Promise.all([supabase.from("bulletins").select("id,period_label,overall_average,class_rank,decision,general_comment,status,created_at,students(full_name,matricule)").order("created_at",{ascending:false}).limit(150),supabase.from("academic_years").select("id,label").eq("is_current",true).maybeSingle()]);
  const canPrepare=["direction","secretariat"].includes(currentRole);
  const classes=canPrepare?await supabase.from("classes").select("id,name").order("level_order"):{data:[]};
  w.innerHTML=head("RÉSULTATS SCOLAIRES","Bulletins","Préparation et suivi des bulletins. Les moyennes ne sont pas calculées automatiquement tant que les règles officielles ne sont pas confirmées.")+
   (canPrepare?'<section class="panel"><h3>Ouvrir une période de bulletins (brouillons)</h3><form id="bulletinDraftForm" class="form-grid"><div class="field"><label>Classe</label><select name="class_id" required><option value="">Choisir une classe</option>'+((classes.data||[]).map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join(""))+'</select></div><div class="field"><label>Période</label><input name="period_label" required maxlength="60" placeholder="Ex. Trimestre 1"></div><div class="wide"><button class="btn">Créer les brouillons</button></div></form><div id="bulletinMessage" class="error"></div><p class="inline-note">Cette action ouvre un dossier de bulletin en brouillon pour chaque élève actif de la classe. Elle ne calcule aucune moyenne et ne publie aucun résultat.</p></section>':"")+
   '<section class="panel"><h3>Bulletins enregistrés</h3>'+(q.error?'<div class="error">'+esc(q.error.message)+'</div>':makeTable(["ÉLÈVE","MATRICULE","PÉRIODE","MOYENNE","STATUT"],(q.data||[]).map(b=>makeRow([esc(b.students&&b.students.full_name||"—"),esc(b.students&&b.students.matricule||"—"),esc(b.period_label),b.overall_average==null?"À compléter":esc(b.overall_average)+"/20",'<span class="pill">'+esc(b.status)+'</span>']))))+'</section>';
  $('#bulletinDraftForm')?.addEventListener("submit",async ev=>{
   ev.preventDefault();if(!yr.data){$('#bulletinMessage').textContent="Aucune année scolaire active.";return}
   const fd=new FormData(ev.currentTarget),students=await supabase.from("students").select("id").eq("class_id",String(fd.get("class_id"))).eq("enrollment_status","active");
   if(students.error){$('#bulletinMessage').textContent=students.error.message;return}
   if(!(students.data||[]).length){$('#bulletinMessage').textContent="Aucun élève actif dans cette classe.";return}
   const payload=students.data.map(s=>({student_id:s.id,academic_year_id:yr.data.id,period_label:String(fd.get("period_label")).trim(),status:"draft",prepared_by:currentUser.id}));
   const save=await supabase.from("bulletins").upsert(payload,{onConflict:"student_id,academic_year_id,period_label",ignoreDuplicates:true});
   if(save.error){$('#bulletinMessage').textContent=save.error.message;return}
   toast("Dossiers de bulletins créés en brouillon.");await renderView("bulletins");
  });
  return;
 }
 if(view==="classes"){
  const [r,yr]=await Promise.all([supabase.from("classes").select("id,name,cycle,section,level_order,capacity,academic_years(label)").order("level_order"),supabase.from("academic_years").select("id,label,is_current").eq("is_current",true).maybeSingle()]);
  let classRowsData=r.data||[];
  if(currentRole==="teacher"){
   const a=await supabase.from("teacher_assignments").select("class_id").eq("teacher_user_id",currentUser.id);
   const ids=[...new Set((a.data||[]).map(x=>x.class_id))];classRowsData=classRowsData.filter(c=>ids.includes(c.id));
  }
  const cycleNames={maternelle:"Maternelle",primaire:"Primaire",college:"Collège",lycee:"Lycée"};
  const classRows=classRowsData.map(c=>makeRow(["<b>"+esc(c.name)+"</b>",esc(cycleNames[c.cycle]||c.cycle),esc(c.section||"—"),esc(c.capacity||"Non définie"),esc(c.academic_years&&c.academic_years.label||"—")]));
  const canManage=currentRole==="direction";
  const action=canManage?'<button class="btn" id="showClassForm">＋ Ajouter une classe</button>':"";
  w.innerHTML=head("ORGANISATION",currentRole==="teacher"?"Mes classes":"Classes",currentRole==="teacher"?"Classes et affectations pédagogiques qui vous sont attribuées.":"Année scolaire active : "+esc(yr.data&&yr.data.label||"Non définie")+".",action)+'<section class="panel">'+(r.error?'<div class="error">'+esc(r.error.message)+'</div>':makeTable(["CLASSE","CYCLE","SECTION","CAPACITÉ","ANNÉE"],classRows))+'</section>';
  if(canManage){w.insertAdjacentHTML("beforeend",'<section class="panel" id="classFormPanel" hidden><h3>Créer une classe</h3><form id="classForm" class="form-grid"><div class="field"><label>Nom de la classe</label><input name="name" required maxlength="80" placeholder="Ex. 5e"></div><div class="field"><label>Cycle</label><select name="cycle" required><option value="maternelle">Maternelle</option><option value="primaire">Primaire</option><option value="college">Collège</option><option value="lycee">Lycée</option></select></div><div class="field"><label>Ordre du niveau</label><input name="level_order" type="number" min="1" max="20" required value="1"></div><div class="field"><label>Section</label><input name="section" maxlength="10"></div><div class="field"><label>Effectif maximal</label><input name="capacity" type="number" min="1"></div><div class="wide"><button class="btn">Enregistrer la classe</button></div></form><div id="classFormMessage" class="error"></div></section>');$('#showClassForm').addEventListener("click",()=>$('#classFormPanel').hidden=!$('#classFormPanel').hidden);$('#classForm').addEventListener("submit",createClass)}
  return;
 }
 const titles={overview:"Tableau de bord",students:"Élèves",classes:"Classes",accounts:"Comptes",grades:"Notes",bulletins:"Bulletins",attendance:"Absences",announcements:"Annonces",resources:"Bibliothèque"};
 w.innerHTML=head("ESPACE SCOLAIRE",titles[view]||"Espace scolaire","Cette rubrique n’est pas disponible pour votre profil.")+'<section class="panel"><div class="empty">Accès non autorisé ou rubrique non disponible.</div></section>';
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
