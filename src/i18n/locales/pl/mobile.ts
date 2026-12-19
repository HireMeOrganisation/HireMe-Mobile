import type { TranslationShape } from "../../types";
import type mobileEn from "../en/mobile";

const mobile: TranslationShape<typeof mobileEn> = {
  appName: "HireMe!",
  subtitle: "Własna automatyzacja CV na Twoim telefonie",
  tabs: {
    tracker: "Aplikacje",
    mailbox: "Poczta",
    profile: "Profil",
    more: "Więcej",
  },
  instances: {
    title: "Połącz z serwerem HireMe!",
    subtitle: "Wpisz adres URL dowolnej instancji backendu HireMe!, aby zacząć.",
    serverUrlLabel: "Adres serwera",
    serverUrlPlaceholder: "https://hireme.example.com",
    labelOptional: "Nazwa własna (opcjonalnie)",
    labelPlaceholder: "Mój serwer HireMe",
    connect: "Połącz",
    connecting: "Sprawdzanie serwera…",
    savedServers: "Zapisane instancje",
    addServer: "Dodaj instancję",
    switchServer: "Zmień instancję",
    currentServer: "Aktywna",
    signedInAs: "Zalogowano jako {{username}}",
    signedOut: "Wylogowano",
    removeServer: "Usuń",
    quickPreset: "Użyj hostowanej instancji ({{host}})",
    errors: {
      invalidUrl: "Podaj prawidłowy adres http:// lub https://.",
      mixedContent:
        "Aplikacja mobilna działa przez HTTPS, więc przeglądarka blokuje zwykłe serwery http://. Użyj backendu HTTPS (np. Caddy TLS lub Cloudflare Tunnel) albo uruchom aplikację mobilną po HTTP w sieci LAN.",
      corsOrUnreachable:
        "Nie udało się połączyć z serwerem. Sprawdź adres i certyfikat HTTPS. Jeśli serwer ma ustawione AllowedOrigins w appsettings.Production.json, dodaj {{origin}} lub zostaw AllowedOrigins puste.",
      notHireMe:
        "Serwer odpowiedział, ale nie wygląda na kompatybilny backend HireMe!.",
      unhealthy:
        "Test stanu serwera zgłosił błąd (baza danych może być niedostępna).",
    },
    healthy: "Połączono z backendem HireMe!",
  },
  auth: {
    turnstileHandoffTitle: "Cloudflare Turnstile jest włączony na tym serwerze",
    turnstileHandoffBody:
      "Tokeny Cloudflare Turnstile są powiązane z domeną serwera. Zakończ ten krok na stronie swojego serwera, a potem wróć tutaj, aby się zalogować.",
    openServerPage: "Otwórz na serwerze",
    changeServer: "Zmień serwer",
    staySignedIn: "Zapamiętaj mnie (14 dni)",
    sessionExpired: "Sesja wygasła. Zaloguj się ponownie.",
  },
  spaces: {
    selectSpace: "Wybierz Space",
    noSpacesTitle: "Brak Space'ów",
    noSpacesBody:
      "Utwórz pierwszy Space kandydata, aby zarządzać profilem, śledzić aplikacje i generować dopasowane CV.",
    mySpaces: "Moje Space'y",
    allSpaces: "Wszystkie Space'y (Op)",
    manageAccess: "Dostęp i moderatorzy",
    createSpace: "Nowy Space",
  },
  tracker: {
    quickCapture: "Szybki import",
    shareJobHint: "Dodaj ofertę z linku, zrzutu ekranu, zdjęcia lub dokumentu",
    sharedImportBanner:
      "Zaimportowano z menu Udostępnij — gotowe do ekstrakcji AI!",
    takeOrPickPhoto: "Aparat / Zrzuty",
    pickDocuments: "PDF / Dokumenty",
    sharePdf: "Udostępnij PDF",
    downloadPdf: "Pobierz PDF",
    previewCv: "Podgląd CV",
    noApplications: "Brak aplikacji",
    noApplicationsHint:
      "Dotknij +, aby zaimportować ofertę przez AI lub dodać aplikację ręcznie.",
    changeStatus: "Zmień status",
  },
  profile: {
    aiChat: "Czat AI Profilu",
    aiImport: "Import AI",
    unsavedChanges: "Masz niezapisane zmiany w profilu",
    saveProfile: "Zapisz",
    discard: "Odrzuć",
    candidatePhoto: "Zdjęcie kandydata",
    uploadPhoto: "Wgraj zdjęcie",
    removePhoto: "Usuń zdjęcie",
  },
  more: {
    account: "Konto",
    appearance: "Wygląd i język",
    themeLight: "Jasny",
    themeDark: "Ciemny",
    themeSystem: "Systemowy",
    language: "Język",
    installApp: "Zainstaluj na telefonie",
    installAlreadyInstalled: "Działa jako zainstalowana aplikacja",
    installNow: "Zainstaluj aplikację",
    iosInstallTitle: "Instalacja na iPhone / iPad",
    iosInstallSteps:
      "1. Otwórz tę stronę w Safari. 2. Dotknij przycisku Udostępnij na dole. 3. Wybierz „Dodaj do ekranu początkowego”.",
    androidInstallTitle: "Instalacja na Androidzie",
    androidInstallSteps:
      "Dotknij „Zainstaluj aplikację” poniżej lub otwórz menu przeglądarki (⋮) i wybierz „Zainstaluj aplikację”.",
    adminSection: "Administracja (Op)",
    manageUsers: "Zarządzaj użytkownikami",
    appConfiguration: "Konfiguracja aplikacji",
    openHangfire: "Otwórz panel Hangfire",
    hangfireExternalNote:
      "Otwiera panel Hangfire serwera w nowej karcie przeglądarki (wymagane przez politykę cookies na iOS).",
    backendVersion: "Backend",
    mobileVersion: "Mobile PWA",
    offlineBanner: "Jesteś offline. Część funkcji wymaga połączenia z siecią.",
    updateAvailable: "Dostępna jest nowa wersja HireMe! Mobile.",
    reloadNow: "Aktualizuj",
  },
};

export default mobile;
