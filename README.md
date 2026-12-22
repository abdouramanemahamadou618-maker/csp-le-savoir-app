# CSP Le Savoir — portail scolaire sécurisé

PWA du Complexe Scolaire Privé Le Savoir, Niamey. Cette branche refonte-architecture-csp contient la nouvelle interface marron et blanc et sa connexion au projet Supabase dédié.

## Architecture
- Projet Supabase indépendant : wdmygqrafluvlhhqenep (région eu-west-3).
- Authentification par identifiant/matricule et mot de passe. Les identifiants sont transformés côté application en alias Auth internes sur le domaine réservé .invalid; aucun e-mail réel n’est requis pour la connexion.
- Rôles : direction, secrétariat, enseignant, élève, parent.
- Création des comptes via Edge Function create-school-user, protégée par JWT et réservée aux comptes portant le rôle direction.
- Suspension, réactivation et réinitialisation des mots de passe via Edge Function manage-school-user, réservée à la direction.
- Pour un élève, l’identifiant doit correspondre à un matricule déjà créé dans students. Pour un parent, plusieurs matricules peuvent être rattachés à un seul compte.
- RLS activée sur toutes les tables exposées du schéma public; aucun rôle ne peut s’attribuer lui-même un rôle administratif.
- Notes, bulletins, absences, ressources, annonces et journal d’audit sont préparés dans la base.

## Tables
profiles, user_roles, academic_years, classes, students, parent_student_links, subjects, teacher_assignments, assessments, grades, attendance, announcements, learning_resources, audit_logs, bulletins, bulletin_lines.

## Initialisation requise avant le premier test connecté
1. Dans Supabase Dashboard > Authentication > Users, créer manuellement le premier utilisateur de direction avec son e-mail réel et un mot de passe temporaire. Le premier administrateur pourra se connecter avec cet e-mail réel; les comptes créés ensuite se connecteront avec leur identifiant scolaire.
2. Dans SQL Editor, remplacer UUID_DU_COMPTE_DIRECTION par l’ID Auth du compte créé, puis exécuter :

~~~sql
insert into public.profiles (id, full_name, login_identifier, contact_email)
values ('UUID_DU_COMPTE_DIRECTION', 'Direction CSP Le Savoir', 'DIRECTION-CSP', 'ADRESSE_EMAIL_REELLE');

insert into public.user_roles (user_id, role, is_active)
values ('UUID_DU_COMPTE_DIRECTION', 'direction', true);
~~~

3. Se connecter au portail avec l’e-mail réel du premier compte et son mot de passe temporaire.
4. Depuis Comptes utilisateurs, créer les autres comptes et attribuer les matricules aux élèves / parents.
5. Créer l’année scolaire, les classes, les matières et les affectations enseignants avant d’ouvrir la saisie des notes.

## Important
- Le calcul des moyennes, coefficients, arrondis, rangs et décisions de bulletin n’est pas activé : les règles officielles de l’établissement doivent d’abord être confirmées.
- Les bulletins ne sont pas calculés automatiquement ni exportés en PDF à ce stade.
- Les chiffres fictifs de l’ancienne maquette ont été retirés.
- La publication sur le site en production n’est pas effectuée par cette branche. Tester d’abord la branche et les comptes de test.
- Le logo institutionnel secondaire (armoiries du Niger ou logo ministériel) n’est pas encore intégré : utiliser uniquement un fichier officiel validé par l’établissement.

Conçu par AMSSS Technological Innovation.
