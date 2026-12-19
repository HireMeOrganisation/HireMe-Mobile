const mobile = {
  appName: "HireMe!",
  subtitle: "Self-hosted CV automation on your phone",
  tabs: {
    tracker: "Tracker",
    mailbox: "Mailbox",
    profile: "Profile",
    more: "More",
  },
  instances: {
    title: "Connect to a HireMe! Server",
    subtitle: "Enter the URL of any HireMe! backend instance to get started.",
    serverUrlLabel: "Server URL",
    serverUrlPlaceholder: "https://hireme.example.com",
    labelOptional: "Friendly name (optional)",
    labelPlaceholder: "My HireMe Server",
    connect: "Connect",
    connecting: "Checking server…",
    savedServers: "Saved Instances",
    addServer: "Add Instance",
    switchServer: "Switch Instance",
    currentServer: "Active",
    signedInAs: "Signed in as {{username}}",
    signedOut: "Not signed in",
    removeServer: "Remove",
    quickPreset: "Use hosted demo ({{host}})",
    errors: {
      invalidUrl: "Enter a valid http:// or https:// server URL.",
      mixedContent:
        "This mobile app is loaded over HTTPS, so your browser blocks plain http:// servers. Use an HTTPS backend (e.g. Caddy TLS or Cloudflare Tunnel), or open the mobile app over HTTP on your LAN.",
      corsOrUnreachable:
        "Could not reach this server. Verify the URL is online and HTTPS is valid. If the server sets custom AllowedOrigins in appsettings.Production.json, add this app's origin ({{origin}}) or leave AllowedOrigins empty.",
      notHireMe:
        "The server responded, but it does not look like a compatible HireMe! backend instance.",
      unhealthy:
        "Server health check reported unhealthy (database may be offline).",
    },
    healthy: "Connected to HireMe! backend",
  },
  auth: {
    turnstileHandoffTitle: "Cloudflare Turnstile enabled on this server",
    turnstileHandoffBody:
      "Cloudflare Turnstile tokens are bound to your server's own domain. Complete this step on your server's web page, then return here to sign in.",
    openServerPage: "Open on Server",
    changeServer: "Change Server",
    staySignedIn: "Keep me signed in (14 days)",
    sessionExpired: "Your session expired. Please sign in again.",
  },
  spaces: {
    selectSpace: "Select Space",
    noSpacesTitle: "No Spaces yet",
    noSpacesBody:
      "Create your first candidate Space to manage your profile, track applications, and generate tailored CVs.",
    mySpaces: "My Spaces",
    allSpaces: "All Spaces (Op)",
    manageAccess: "Access & Mods",
    createSpace: "New Space",
  },
  tracker: {
    quickCapture: "Quick Capture",
    shareJobHint: "Capture a job from a link, screenshot, photo, or document",
    sharedImportBanner: "Imported from share sheet — ready to extract!",
    takeOrPickPhoto: "Camera / Screenshots",
    pickDocuments: "PDF / Docs",
    sharePdf: "Share PDF",
    downloadPdf: "Download PDF",
    previewCv: "Preview CV",
    noApplications: "No applications yet",
    noApplicationsHint:
      "Tap + to capture a job listing with AI or add an application manually.",
    changeStatus: "Change Status",
  },
  profile: {
    aiChat: "AI Profile Chat",
    aiImport: "AI Import",
    unsavedChanges: "You have unsaved profile changes",
    saveProfile: "Save",
    discard: "Discard",
    candidatePhoto: "Candidate Photo",
    uploadPhoto: "Upload Photo",
    removePhoto: "Remove Photo",
  },
  more: {
    account: "Account",
    appearance: "Appearance & Language",
    themeLight: "Light",
    themeDark: "Dark",
    themeSystem: "System",
    language: "Language",
    installApp: "Install on Phone",
    installAlreadyInstalled: "Running as installed app",
    installNow: "Install App",
    iosInstallTitle: "Install on iPhone / iPad",
    iosInstallSteps:
      "1. Open this page in Safari. 2. Tap the Share button at the bottom. 3. Tap \"Add to Home Screen\".",
    androidInstallTitle: "Install on Android",
    androidInstallSteps:
      "Tap \"Install App\" below, or open your browser menu (⋮) and choose \"Install app\" / \"Add to Home screen\".",
    adminSection: "Administration (Op)",
    manageUsers: "Manage Users",
    appConfiguration: "App Configuration",
    openHangfire: "Open Hangfire Dashboard",
    hangfireExternalNote:
      "Opens your server's Hangfire dashboard in a browser tab (required for iOS cookie security).",
    backendVersion: "Backend",
    mobileVersion: "Mobile PWA",
    offlineBanner: "You are offline. Some actions require a network connection.",
    updateAvailable: "A new version of HireMe! Mobile is available.",
    reloadNow: "Update",
  },
};

export default mobile;
