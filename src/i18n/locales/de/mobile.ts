import type { TranslationShape } from "../../types";
import type mobileEn from "../en/mobile";

const mobile: TranslationShape<typeof mobileEn> = {
  appName: "HireMe!",
  subtitle: "Selbstgehostete Lebenslauf-Automatisierung fürs Smartphone",
  tabs: {
    tracker: "Tracker",
    mailbox: "Postfach",
    profile: "Profil",
    more: "Mehr",
  },
  instances: {
    title: "Mit HireMe!-Server verbinden",
    subtitle:
      "Gib die URL einer beliebigen HireMe!-Backend-Instanz ein, um zu starten.",
    serverUrlLabel: "Server-URL",
    serverUrlPlaceholder: "https://hireme.example.com",
    labelOptional: "Anzeigename (optional)",
    labelPlaceholder: "Mein HireMe-Server",
    connect: "Verbinden",
    connecting: "Server wird geprüft…",
    savedServers: "Gespeicherte Instanzen",
    addServer: "Instanz hinzufügen",
    switchServer: "Instanz wechseln",
    currentServer: "Aktiv",
    signedInAs: "Angemeldet als {{username}}",
    signedOut: "Nicht angemeldet",
    removeServer: "Entfernen",
    quickPreset: "Gehostete Instanz nutzen ({{host}})",
    errors: {
      invalidUrl: "Bitte gib eine gültige http://- oder https://-URL ein.",
      mixedContent:
        "Diese Mobile-App wird über HTTPS geladen, daher blockiert der Browser reine http://-Server. Nutze ein HTTPS-Backend (z. B. Caddy TLS oder Cloudflare Tunnel) oder öffne die App im LAN über HTTP.",
      corsOrUnreachable:
        "Server nicht erreichbar. Prüfe URL und HTTPS-Zertifikat. Falls AllowedOrigins in appsettings.Production.json gesetzt ist, füge {{origin}} hinzu oder lasse AllowedOrigins leer.",
      notHireMe:
        "Der Server hat geantwortet, scheint aber kein kompatibles HireMe!-Backend zu sein.",
      unhealthy:
        "Der Server-Status meldet Fehler (Datenbank möglicherweise nicht erreichbar).",
    },
    healthy: "Mit HireMe!-Backend verbunden",
  },
  auth: {
    turnstileHandoffTitle: "Cloudflare Turnstile ist auf diesem Server aktiv",
    turnstileHandoffBody:
      "Cloudflare-Turnstile-Tokens sind an die Domain deines Servers gebunden. Schließe diesen Schritt auf der Webseite deines Servers ab und kehre dann zum Anmelden zurück.",
    openServerPage: "Auf Server öffnen",
    changeServer: "Server wechseln",
    staySignedIn: "Angemeldet bleiben (14 Tage)",
    sessionExpired: "Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.",
  },
  spaces: {
    selectSpace: "Space auswählen",
    noSpacesTitle: "Noch keine Spaces",
    noSpacesBody:
      "Erstelle deinen ersten Kandidaten-Space, um Profil, Bewerbungen und maßgeschneiderte Lebensläufe zu verwalten.",
    mySpaces: "Meine Spaces",
    allSpaces: "Alle Spaces (Op)",
    manageAccess: "Zugriff & Mods",
    createSpace: "Neuer Space",
  },
  tracker: {
    quickCapture: "Schnellerfassung",
    shareJobHint: "Stellenanzeige per Link, Screenshot, Foto oder Dokument erfassen",
    sharedImportBanner: "Über Teilen-Menü übernommen — bereit zur KI-Extraktion!",
    takeOrPickPhoto: "Kamera / Screenshots",
    pickDocuments: "PDF / Dokumente",
    sharePdf: "PDF teilen",
    downloadPdf: "PDF herunterladen",
    previewCv: "Lebenslauf-Vorschau",
    noApplications: "Noch keine Bewerbungen",
    noApplicationsHint:
      "Tippe auf +, um eine Stelle per KI zu erfassen oder manuell anzulegen.",
    changeStatus: "Status ändern",
  },
  profile: {
    aiChat: "KI-Profil-Chat",
    aiImport: "KI-Import",
    unsavedChanges: "Du hast ungespeicherte Profiländerungen",
    saveProfile: "Speichern",
    discard: "Verwerfen",
    candidatePhoto: "Bewerbungsfoto",
    uploadPhoto: "Foto hochladen",
    removePhoto: "Foto entfernen",
  },
  more: {
    account: "Konto",
    appearance: "Darstellung & Sprache",
    themeLight: "Hell",
    themeDark: "Dunkel",
    themeSystem: "System",
    language: "Sprache",
    installApp: "Auf Smartphone installieren",
    installAlreadyInstalled: "Läuft als installierte App",
    installNow: "App installieren",
    iosInstallTitle: "Auf iPhone / iPad installieren",
    iosInstallSteps:
      "1. Diese Seite in Safari öffnen. 2. Unten auf Teilen tippen. 3. „Zum Home-Bildschirm“ wählen.",
    androidInstallTitle: "Auf Android installieren",
    androidInstallSteps:
      "Tippe unten auf „App installieren“ oder öffne das Browsermenü (⋮) und wähle „App installieren“.",
    adminSection: "Administration (Op)",
    manageUsers: "Benutzer verwalten",
    appConfiguration: "App-Konfiguration",
    openHangfire: "Hangfire-Dashboard öffnen",
    hangfireExternalNote:
      "Öffnet das Hangfire-Dashboard deines Servers in einem Browser-Tab (erforderlich wegen iOS-Cookie-Richtlinien).",
    backendVersion: "Backend",
    mobileVersion: "Mobile PWA",
    offlineBanner:
      "Du bist offline. Einige Aktionen benötigen eine Netzwerkverbindung.",
    updateAvailable: "Eine neue Version von HireMe! Mobile ist verfügbar.",
    reloadNow: "Aktualisieren",
  },
};

export default mobile;
