import { createContext, useContext, useState, ReactNode } from "react";

type Language = "cs" | "en";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language>(() => {
    // Check if user has manually set a language preference
    const savedLanguage = localStorage.getItem('language');
    if (savedLanguage === 'cs' || savedLanguage === 'en') {
      return savedLanguage;
    }
    
    // Detect browser language
    const browserLanguage = navigator.language.toLowerCase();
    // If browser language is Czech, use Czech, otherwise use English
    return browserLanguage.startsWith('cs') ? 'cs' : 'en';
  });

  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem('language', lang);
  };

  const t = (key: string): string => {
    const translations = language === "cs" ? translationsCs : translationsEn;
    return translations[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
};

const translationsCs: Record<string, string> = {
  // Header
  "header.profile": "Profil",
  "header.login": "Přihlášení",
  "header.logout": "Odhlásit",
  "header.contestManagement": "Správa soutěží",
  "header.adminPanel": "Admin Panel",
  "header.changePassword": "Změnit heslo",
  "header.linkAccounts": "Propojit účty",
  
  // Support
  "support.title": "Potřebujete pomoc?",
  "support.description": "Kontaktujte nás pro podporu nebo v případě jakýchkoliv dotazů.",
  "support.contact": "Kontakt",
  "support.email": "Email: podpora@skola.cz",
  
  // Contact
  "contact.emailDisabledTitle": "Odesílání emailů je momentálně zakázáno",
  "contact.emailDisabled": "Denní limit pro odesílání emailů byl přečerpán. Zkuste to prosím zítra nebo kontaktujte administrátora.",
  
  // Auth
  "auth.login": "Přihlášení",
  "auth.register": "Registrace",
  "auth.resetPassword": "Reset hesla",
  "auth.email": "Email",
  "auth.password": "Heslo",
  "auth.fullName": "Celé jméno",
  "auth.class": "Třída",
  "auth.loginButton": "Přihlásit se",
  "auth.registerButton": "Registrovat se",
  "auth.or": "nebo",
  "auth.googleSignIn": "Přihlásit se přes Google",
  "auth.noAccount": "Nemáte účet?",
  "auth.hasAccount": "Již máte účet?",
  "auth.forgotPassword": "Zapomenuté heslo?",
  "auth.backToLogin": "Zpět na přihlášení",
  "auth.sendResetEmail": "Odeslat reset email",
  "auth.selectClass": "Vyberte třídu",
  "auth.fullNamePlaceholder": "Uveďte své skutečné jméno pro identifikaci při přihlášení do soutěže.",
  "auth.emailPlaceholder": "Zadejte školní email",
  "auth.passwordPlaceholder": "Zadejte heslo",
  "auth.loading": "Načítání...",
  "auth.unregistered": "Účet není zaregistrován",
  "auth.unregisteredDesc": "Váš email není zaregistrován v systému školních soutěží. Kontaktujte administrátora pro registraci.",
  "auth.signOut": "Odhlásit se",
  "auth.signingOut": "Odhlašování...",
  "auth.passwordWeak": "Slabé heslo - použijte alespoň 8 znaků, velká a malá písmena, čísla",
  "auth.passwordMedium": "Středně silné heslo",
  "auth.passwordStrong": "Silné heslo",
  "auth.registrationSuccess": "Registrace byla úspěšná! Zkontrolujte si prosím email pro potvrzení účtu.",
  "auth.registrationSuccessTeacher": "Registrace byla úspěšná! Zkontrolujte si prosím email pro potvrzení účtu. Váš účet poté čeká na schválení administrátorem.",
  "auth.emailDisabled": "Odesílání emailů je momentálně zakázáno kvůli přečerpání denního limitu. Zkuste to prosím zítra.",
  "auth.rateLimitError": "Příliš mnoho pokusů o reset hesla. Počkejte prosím několik minut a zkuste to znovu.",
  
  // Contest
  "contest.title": "Název",
  "contest.description": "Popis",
  "contest.category": "Kategorie",
  "contest.startDate": "Začátek",
  "contest.endDate": "Konec",
  "contest.registrationDeadline": "Uzávěrka přihlášek",
  "contest.maxParticipants": "Max. účastníků",
  "contest.currentParticipants": "účastníků",
  "contest.rules": "Pravidla",
  "contest.prizes": "Ceny",
  "contest.attachments": "Přílohy",
  "contest.imageUrl": "URL obrázku",
  "contest.status": "Stav",
  "contest.organizer": "Organizátor",
  "contest.register": "Přihlásit se",
  "contest.unregister": "Odhlásit se",
  "contest.edit": "Upravit",
  "contest.delete": "Smazat",
  "contest.back": "Zpět",
  "contest.add": "Přidat soutěž",
  "contest.upcoming": "Nadcházející",
  "contest.active": "Probíhající",
  "contest.finished": "Ukončené",
  "contest.cancelled": "Zrušené",
  "contest.search": "Hledat soutěže...",
  "contest.allCategories": "Všechny kategorie",
  "contest.noContests": "Žádné soutěže nenalezeny",
  "contest.uploadFiles": "Nahrát soubory (max 50 MB)",
  "contest.fileLimit": "Maximální velikost souboru: 50 MB",
  "contest.participants": "Účastníci",
  
  // Admin
  "admin.title": "Administrace",
  "admin.description": "Správa systému školních soutěží",
  "admin.approvals": "Schvalování učitelů",
  "admin.categories": "Správa kategorií",
  "admin.classes": "Správa tříd",
  "admin.teachers": "Správa učitelů",
  "admin.backToOverview": "Zpět na přehled",
  
  // Change Password
  "changePassword.title": "Změna hesla",
  "changePassword.description": "Zadejte své současné heslo a poté dvakrát nové heslo",
  "changePassword.current": "Současné heslo",
  "changePassword.new": "Nové heslo",
  "changePassword.confirm": "Potvrdit nové heslo",
  "changePassword.cancel": "Zrušit",
  "changePassword.change": "Změnit heslo",
  "changePassword.currentPlaceholder": "Zadejte současné heslo",
  "changePassword.newPlaceholder": "Zadejte nové heslo",
  "changePassword.confirmPlaceholder": "Zadejte nové heslo znovu",
  
  // Common
  "common.loading": "Načítání...",
  "common.error": "Chyba",
  "common.success": "Úspěch",
  "common.save": "Uložit",
  "common.cancel": "Zrušit",
  "common.delete": "Smazat",
  "common.add": "Přidat",
  "common.back": "Zpět",
  "common.backToMain": "Zpět na hlavní stránku",
  "common.backToOverview": "Zpět na přehled",
  
  // Categories
  "category.addNew": "Přidat novou kategorii",
  "category.create": "Vytvořte novou kategorii pro soutěže",
  "category.name": "Název kategorie",
  "category.backgroundColor": "Barva pozadí",
  "category.textColor": "Barva textu",
  "category.preview": "Náhled kategorie",
  "category.existing": "Existující kategorie",
  "category.manage": "Spravujte kategorie soutěží",
  "category.none": "Žádné kategorie nebyly nalezeny.",
  "category.created": "Kategorie vytvořena",
  "category.createdDesc": "Nová kategorie byla úspěšně vytvořena.",
  "category.updated": "Kategorie aktualizována",
  "category.updatedDesc": "Kategorie byla úspěšně aktualizována.",
  "category.deleted": "Kategorie smazána",
  "category.deletedDesc": "Kategorie byla úspěšně odstraněna.",
  "category.deleteError": "Nepodařilo se odstranit kategorii. Možná je používána soutěžemi.",
  "category.emptyError": "Název kategorie nesmí být prázdný.",
  "category.confirmDelete": "Opravdu chcete smazat tuto kategorii?",
  "category.deleteWarning": "Tato akce je nevratná. Kategorie bude trvale odstraněna. Pokud je kategorie používána existujícími soutěžemi, nebude možné ji odstranit.",
  
  // Classes
  "class.management": "Správa tříd",
  "class.namePlaceholder": "Název třídy (např. 2.A)",
  "class.deleted": "Třída byla smazána.",
  "class.added": "Třída byla přidána.",
  "class.deleteError": "Nepodařilo se smazat třídu. Možná je přiřazena nějakým uživatelům.",
  "class.loadError": "Nepodařilo se načíst třídy.",
  "class.confirmDelete": "Opravdu chcete smazat tuto třídu?",
  
  // Teachers
  "teacher.management": "Správa učitelů",
  "teacher.manageDesc": "Spravujte učitele v systému - odeberte jim roli učitele a přiřaďte roli studenta",
  "teacher.none": "Žádní schválení učitelé",
  "teacher.name": "Jméno",
  "teacher.email": "Email",
  "teacher.class": "Třída",
  "teacher.actions": "Akce",
  "teacher.notSpecified": "Neuvedeno",
  "teacher.removeRole": "Odebrat roli učitele",
  "teacher.confirmRemove": "Opravdu chcete odebrat roli učitele uživateli",
  "teacher.confirmRemoveDesc": "Bude mu přiřazena role studenta.",
  "teacher.roleRemoved": "Role učitele byla odebrána a přiřazena role studenta",
  "teacher.removeError": "Nepodařilo se odebrat roli učitele",
  "teacher.loadError": "Nepodařilo se načíst učitele",
  
  // User Approval
  "approval.title": "Schvalování učitelů",
  "approval.description": "Spravujte žádosti učitelů o přístup do systému",
  "approval.noPending": "Žádné čekající žádosti",
  "approval.approve": "Schválit",
  "approval.reject": "Zamítnout",
  "approval.approved": "Schváleno",
  "approval.approvedDesc": "Učitel byl úspěšně schválen",
  "approval.rejected": "Zamítnuto",
  "approval.rejectedDesc": "Žádost učitele byla zamítnuta",
  "approval.approveError": "Nepodařilo se schválit učitele",
  "approval.rejectError": "Nepodařilo se zamítnout učitele",
  "approval.loadError": "Nepodařilo se načíst čekající učitele",
  
  // Contest Management
  "contestMgmt.title": "Správa soutěží",
  "contestMgmt.addNew": "Přidat novou soutěž",
  
  // Profile Settings
  "profile.settings": "Nastavení profilu",
  "profile.settingsDesc": "Přizpůsobte si vzhled a jazyk aplikace podle svých preferencí",
  "profile.appearance": "Vzhled",
  "profile.appearanceDesc": "Upravte téma aplikace podle svých preferencí",
  "profile.theme": "Barevné téma",
  "profile.themeDesc": "Vyberte si světlý nebo tmavý režim",
  "profile.language": "Jazyk",
  "profile.languageDesc": "Změňte jazyk rozhraní aplikace",
  "profile.selectLanguage": "Vybrat jazyk",
  "profile.selectLanguageDesc": "Zvolte preferovaný jazyk aplikace",
  "contestMgmt.edit": "Upravit soutěž",
  "contestMgmt.addDesc": "Vyplňte formulář pro vytvoření nové školní soutěže",
  "contestMgmt.editDesc": "Upravte údaje o soutěži",
  "contestMgmt.namePlaceholder": "Název soutěže",
  "contestMgmt.categoryPlaceholder": "Vyberte kategorii",
  "contestMgmt.descPlaceholder": "Krátký popis soutěže",
  "contestMgmt.prizeExample": "Např. 1. místo: tablet, 2. místo: kniha",
  "contestMgmt.rulesPlaceholder": "Detailní pravidla a podmínky soutěže",
  "contestMgmt.maxParticipantsPlaceholder": "Např. 50",
  "contestMgmt.imageUrlPlaceholder": "https://example.com/image.jpg",
  "contestMgmt.uploading": "Nahrávání...",
  "contestMgmt.filesUploaded": "Soubory nahrány",
  "contestMgmt.filesUploadedDesc": "Úspěšně nahráno {count} souborů",
  "contestMgmt.uploadError": "Chyba při nahrávání",
  "contestMgmt.fileRemoved": "Soubor odebrán",
  "contestMgmt.fileRemovedDesc": "Soubor byl úspěšně odstraněn",
  "contestMgmt.removeError": "Chyba při odebírání",
  "contestMgmt.saving": "Ukládání...",
  "contestMgmt.adding": "Přidávání...",
  "contestMgmt.saveChanges": "Uložit změny",
  "contestMgmt.addContest": "Přidat soutěž",
  "contestMgmt.updated": "Soutěž byla upravena",
  "contestMgmt.updatedDesc": "Soutěž byla úspěšně aktualizována.",
  "contestMgmt.added": "Soutěž byla přidána",
  "contestMgmt.addedDesc": "Nová soutěž byla úspěšně vytvořena.",
  "contestMgmt.notLoggedIn": "Uživatel není přihlášen",
  
  // Index Page
  "index.title": "Školní soutěže",
  "index.subtitle": "Objevte zajímavé soutěže, rozšiřte své znalosti a získejte nové zkušenosti",
  "index.noContestsMatch": "Nenalezeny žádné soutěže odpovídající vašim kritériím.",
  "index.noContestsAvailable": "Zatím nejsou dostupné žádné soutěže.",
  
  // Account Settings
  "account.settings": "Nastavení účtu",
  "account.description": "Spravujte své propojené účty a bezpečnostní nastavení",
  "account.linkedAccounts": "Propojené účty",
  "account.linkedDesc": "Propojte své účty Google nebo Microsoft pro snadnější přihlášení",
  "account.google": "Google",
  "account.microsoft": "Microsoft",
  "account.linked": "Propojeno",
  "account.notLinked": "Nepropojeno",
  "account.link": "Propojit",
  "account.unlink": "Odpojit",
  "account.comingSoon": "Brzy spustíme",
  "account.linkError": "Nepodařilo se propojit účet",
  "account.unlinkError": "Nepodařilo se odpojit účet",
  "account.unlinkSuccess": "Účet {provider} byl úspěšně odpojen",
  "account.linkSuccess": "Účet byl úspěšně propojen",
};

const translationsEn: Record<string, string> = {
  // Header
  "header.profile": "Profile",
  "header.login": "Login",
  "header.logout": "Logout",
  "header.contestManagement": "Contest Management",
  "header.adminPanel": "Admin Panel",
  "header.changePassword": "Change Password",
  "header.linkAccounts": "Link Accounts",
  
  // Support
  "support.title": "Need help?",
  "support.description": "Contact us for support or if you have any questions.",
  "support.contact": "Contact",
  "support.email": "Email: support@school.com",
  
  // Contact
  "contact.emailDisabledTitle": "Email sending is currently disabled",
  "contact.emailDisabled": "Daily email sending limit has been exceeded. Please try again tomorrow or contact administrator.",
  
  // Auth
  "auth.login": "Login",
  "auth.register": "Register",
  "auth.resetPassword": "Reset Password",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.fullName": "Full Name",
  "auth.class": "Class",
  "auth.loginButton": "Sign In",
  "auth.registerButton": "Register",
  "auth.or": "or",
  "auth.googleSignIn": "Sign in with Google",
  "auth.noAccount": "Don't have an account?",
  "auth.hasAccount": "Already have an account?",
  "auth.forgotPassword": "Forgot password?",
  "auth.backToLogin": "Back to login",
  "auth.sendResetEmail": "Send reset email",
  "auth.selectClass": "Select class",
  "auth.fullNamePlaceholder": "Enter your real name for identification when registering for contests.",
  "auth.emailPlaceholder": "Enter school email",
  "auth.passwordPlaceholder": "Enter password",
  "auth.loading": "Loading...",
  "auth.unregistered": "Account not registered",
  "auth.unregisteredDesc": "Your email is not registered in the school contest system. Contact administrator for registration.",
  "auth.signOut": "Sign Out",
  "auth.signingOut": "Signing out...",
  "auth.passwordWeak": "Weak password - use at least 8 characters, uppercase and lowercase letters, numbers",
  "auth.passwordMedium": "Medium strength password",
  "auth.passwordStrong": "Strong password",
  "auth.registrationSuccess": "Registration successful! Please check your email to confirm your account.",
  "auth.registrationSuccessTeacher": "Registration successful! Please check your email to confirm your account. Your account is then pending admin approval.",
  "auth.emailDisabled": "Email sending is currently disabled due to exceeding daily limit. Please try again tomorrow.",
  "auth.rateLimitError": "Too many password reset attempts. Please wait a few minutes and try again.",
  
  // Contest
  "contest.title": "Title",
  "contest.description": "Description",
  "contest.category": "Category",
  "contest.startDate": "Start Date",
  "contest.endDate": "End Date",
  "contest.registrationDeadline": "Registration Deadline",
  "contest.maxParticipants": "Max. Participants",
  "contest.currentParticipants": "participants",
  "contest.rules": "Rules",
  "contest.prizes": "Prizes",
  "contest.attachments": "Attachments",
  "contest.imageUrl": "Image URL",
  "contest.status": "Status",
  "contest.organizer": "Organizer",
  "contest.register": "Register",
  "contest.unregister": "Unregister",
  "contest.edit": "Edit",
  "contest.delete": "Delete",
  "contest.back": "Back",
  "contest.add": "Add Contest",
  "contest.upcoming": "Upcoming",
  "contest.active": "Active",
  "contest.finished": "Finished",
  "contest.cancelled": "Cancelled",
  "contest.search": "Search contests...",
  "contest.allCategories": "All categories",
  "contest.noContests": "No contests found",
  "contest.uploadFiles": "Upload files (max 50 MB)",
  "contest.fileLimit": "Maximum file size: 50 MB",
  "contest.participants": "Participants",
  
  // Admin
  "admin.title": "Administration",
  "admin.description": "School contest system management",
  "admin.approvals": "Teacher Approvals",
  "admin.categories": "Category Management",
  "admin.classes": "Class Management",
  "admin.teachers": "Teacher Management",
  "admin.backToOverview": "Back to overview",
  
  // Change Password
  "changePassword.title": "Change Password",
  "changePassword.description": "Enter your current password and then your new password twice",
  "changePassword.current": "Current Password",
  "changePassword.new": "New Password",
  "changePassword.confirm": "Confirm New Password",
  "changePassword.cancel": "Cancel",
  "changePassword.change": "Change Password",
  "changePassword.currentPlaceholder": "Enter current password",
  "changePassword.newPlaceholder": "Enter new password",
  "changePassword.confirmPlaceholder": "Enter new password again",
  
  // Common
  "common.loading": "Loading...",
  "common.error": "Error",
  "common.success": "Success",
  "common.save": "Save",
  "common.cancel": "Cancel",
  "common.delete": "Delete",
  "common.add": "Add",
  "common.back": "Back",
  "common.backToMain": "Back to main page",
  "common.backToOverview": "Back to overview",
  
  // Categories
  "category.addNew": "Add new category",
  "category.create": "Create a new category for contests",
  "category.name": "Category name",
  "category.backgroundColor": "Background color",
  "category.textColor": "Text color",
  "category.preview": "Category preview",
  "category.existing": "Existing categories",
  "category.manage": "Manage contest categories",
  "category.none": "No categories found.",
  "category.created": "Category created",
  "category.createdDesc": "New category was successfully created.",
  "category.updated": "Category updated",
  "category.updatedDesc": "Category was successfully updated.",
  "category.deleted": "Category deleted",
  "category.deletedDesc": "Category was successfully removed.",
  "category.deleteError": "Failed to delete category. It may be used by contests.",
  "category.emptyError": "Category name cannot be empty.",
  "category.confirmDelete": "Are you sure you want to delete this category?",
  "category.deleteWarning": "This action is irreversible. The category will be permanently removed. If the category is used by existing contests, it cannot be deleted.",
  
  // Classes
  "class.management": "Class Management",
  "class.namePlaceholder": "Class name (e.g. 2.A)",
  "class.deleted": "Class was deleted.",
  "class.added": "Class was added.",
  "class.deleteError": "Failed to delete class. It may be assigned to some users.",
  "class.loadError": "Failed to load classes.",
  "class.confirmDelete": "Are you sure you want to delete this class?",
  
  // Teachers
  "teacher.management": "Teacher Management",
  "teacher.manageDesc": "Manage teachers in the system - remove their teacher role and assign student role",
  "teacher.none": "No approved teachers",
  "teacher.name": "Name",
  "teacher.email": "Email",
  "teacher.class": "Class",
  "teacher.actions": "Actions",
  "teacher.notSpecified": "Not specified",
  "teacher.removeRole": "Remove teacher role",
  "teacher.confirmRemove": "Are you sure you want to remove teacher role from user",
  "teacher.confirmRemoveDesc": "They will be assigned student role.",
  "teacher.roleRemoved": "Teacher role was removed and student role was assigned",
  "teacher.removeError": "Failed to remove teacher role",
  "teacher.loadError": "Failed to load teachers",
  
  // User Approval
  "approval.title": "Teacher Approvals",
  "approval.description": "Manage teacher access requests",
  "approval.noPending": "No pending requests",
  "approval.approve": "Approve",
  "approval.reject": "Reject",
  "approval.approved": "Approved",
  "approval.approvedDesc": "Teacher was successfully approved",
  "approval.rejected": "Rejected",
  "approval.rejectedDesc": "Teacher request was rejected",
  "approval.approveError": "Failed to approve teacher",
  "approval.rejectError": "Failed to reject teacher",
  "approval.loadError": "Failed to load pending teachers",
  
  // Contest Management
  "contestMgmt.title": "Contest Management",
  "contestMgmt.addNew": "Add new contest",
  
  // Profile Settings
  "profile.settings": "Profile Settings",
  "profile.settingsDesc": "Customize the appearance and language of the application according to your preferences",
  "profile.appearance": "Appearance",
  "profile.appearanceDesc": "Customize the application theme according to your preferences",
  "profile.theme": "Color theme",
  "profile.themeDesc": "Choose between light and dark mode",
  "profile.language": "Language",
  "profile.languageDesc": "Change the application interface language",
  "profile.selectLanguage": "Select language",
  "profile.selectLanguageDesc": "Choose your preferred application language",
  "contestMgmt.edit": "Edit contest",
  "contestMgmt.addDesc": "Fill out the form to create a new school contest",
  "contestMgmt.editDesc": "Edit contest details",
  "contestMgmt.namePlaceholder": "Contest name",
  "contestMgmt.categoryPlaceholder": "Select category",
  "contestMgmt.descPlaceholder": "Short contest description",
  "contestMgmt.prizeExample": "E.g. 1st place: tablet, 2nd place: book",
  "contestMgmt.rulesPlaceholder": "Detailed contest rules and conditions",
  "contestMgmt.maxParticipantsPlaceholder": "E.g. 50",
  "contestMgmt.imageUrlPlaceholder": "https://example.com/image.jpg",
  "contestMgmt.uploading": "Uploading...",
  "contestMgmt.filesUploaded": "Files uploaded",
  "contestMgmt.filesUploadedDesc": "Successfully uploaded {count} files",
  "contestMgmt.uploadError": "Upload error",
  "contestMgmt.fileRemoved": "File removed",
  "contestMgmt.fileRemovedDesc": "File was successfully removed",
  "contestMgmt.removeError": "Remove error",
  "contestMgmt.saving": "Saving...",
  "contestMgmt.adding": "Adding...",
  "contestMgmt.saveChanges": "Save changes",
  "contestMgmt.addContest": "Add contest",
  "contestMgmt.updated": "Contest updated",
  "contestMgmt.updatedDesc": "Contest was successfully updated.",
  "contestMgmt.added": "Contest added",
  "contestMgmt.addedDesc": "New contest was successfully created.",
  "contestMgmt.notLoggedIn": "User is not logged in",
  
  // Index Page
  "index.title": "School Contests",
  "index.subtitle": "Discover interesting contests, expand your knowledge and gain new experiences",
  "index.noContestsMatch": "No contests found matching your criteria.",
  "index.noContestsAvailable": "No contests available yet.",
  
  // Account Settings
  "account.settings": "Account Settings",
  "account.description": "Manage your linked accounts and security settings",
  "account.linkedAccounts": "Linked Accounts",
  "account.linkedDesc": "Link your Google or Microsoft accounts for easier sign in",
  "account.google": "Google",
  "account.microsoft": "Microsoft",
  "account.linked": "Linked",
  "account.notLinked": "Not linked",
  "account.link": "Link",
  "account.unlink": "Unlink",
  "account.comingSoon": "Coming soon",
  "account.linkError": "Failed to link account",
  "account.unlinkError": "Failed to unlink account",
  "account.unlinkSuccess": "{provider} account was successfully unlinked",
  "account.linkSuccess": "Account was successfully linked",
};
