import React, { createContext, useContext, useState, useEffect } from "react";

export type Language = "en" | "hi" | "mr";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Navigation
    "nav.home": "Home",
    "nav.attendance": "Attendance",
    "nav.homework": "Homework",
    "nav.ai": "AI",
    "nav.alerts": "Alerts",
    
    // Dashboard
    "dashboard.welcome": "Welcome back,",
    "dashboard.title": "Parent Dashboard",
    "dashboard.attendance": "Attendance",
    "dashboard.performance": "Performance",
    "dashboard.daysPresent": "days present",
    "dashboard.average": "average",
    "dashboard.attendanceOverview": "Attendance Overview",
    "dashboard.viewAll": "View All",
    "dashboard.present": "Present",
    "dashboard.absent": "Absent",
    "dashboard.late": "Late",
    "dashboard.performanceTrend": "Performance Trend",
    "dashboard.details": "Details",
    "dashboard.aiInsights": "AI Insights",
    "dashboard.grades": "Grades",
    "dashboard.leave": "Leave",
    
    // Student
    "student.rollNo": "Roll No",
    "student.class": "Class",
    "student.section": "Section",
    
    // Attendance
    "attendance.title": "Attendance",
    "attendance.monthly": "Monthly Breakdown",
    "attendance.recent": "Recent Records",
    
    // Homework
    "homework.title": "Homework & Assignments",
    "homework.pending": "Pending",
    "homework.overdue": "Overdue",
    "homework.all": "All",
    "homework.homework": "Homework",
    "homework.assignments": "Assignments",
    "homework.done": "Done",
    "homework.dueToday": "Due Today",
    "homework.dueTomorrow": "Due Tomorrow",
    "homework.submitted": "Submitted",
    
    // Leave
    "leave.title": "Leave Application",
    "leave.newApplication": "New Application",
    "leave.leaveType": "Leave Type",
    "leave.selectType": "Select leave type",
    "leave.fromDate": "From Date",
    "leave.toDate": "To Date",
    "leave.reason": "Reason",
    "leave.enterReason": "Enter reason for leave...",
    "leave.submit": "Submit Application",
    "leave.submitting": "Submitting...",
    "leave.history": "Leave History",
    "leave.appliedOn": "Applied on",
    "leave.approved": "Approved",
    "leave.rejected": "Rejected",
    "leave.pending": "Pending",
    "leave.sickLeave": "Sick Leave",
    "leave.medical": "Medical",
    "leave.familyFunction": "Family Function",
    "leave.personal": "Personal",
    "leave.emergency": "Emergency",
    "leave.other": "Other",
    
    // AI Insights
    "ai.title": "AI Insights",
    "ai.riskAnalysis": "Risk Analysis",
    "ai.lowRisk": "Low Risk",
    "ai.mediumRisk": "Medium Risk",
    "ai.highRisk": "High Risk",
    "ai.personalizedTips": "Personalized Tips",
    "ai.predictions": "Predictions",
    
    // Notifications
    "notifications.title": "Notifications",
    "notifications.markAllRead": "Mark all as read",
    "notifications.noNotifications": "No notifications",
    
    // Settings
    "settings.title": "Settings",
    "settings.profile": "Profile",
    "settings.editProfile": "Edit Profile",
    "settings.language": "Language",
    "settings.selectLanguage": "Select Language",
    "settings.notifications": "Notifications",
    "settings.pushNotifications": "Push Notifications",
    "settings.emailAlerts": "Email Alerts",
    "settings.darkMode": "Dark Mode",
    "settings.help": "Help & Support",
    "settings.logout": "Logout",
    "settings.version": "Version",
    
    // Common
    "common.select": "Select",
    "common.save": "Save",
    "common.cancel": "Cancel",
    "common.loading": "Loading...",
    "common.error": "Error",
    "common.success": "Success",
  },
  hi: {
    // Navigation
    "nav.home": "होम",
    "nav.attendance": "उपस्थिति",
    "nav.homework": "गृहकार्य",
    "nav.ai": "AI",
    "nav.alerts": "सूचनाएं",
    
    // Dashboard
    "dashboard.welcome": "स्वागत है,",
    "dashboard.title": "अभिभावक डैशबोर्ड",
    "dashboard.attendance": "उपस्थिति",
    "dashboard.performance": "प्रदर्शन",
    "dashboard.daysPresent": "दिन उपस्थित",
    "dashboard.average": "औसत",
    "dashboard.attendanceOverview": "उपस्थिति विवरण",
    "dashboard.viewAll": "सभी देखें",
    "dashboard.present": "उपस्थित",
    "dashboard.absent": "अनुपस्थित",
    "dashboard.late": "देरी",
    "dashboard.performanceTrend": "प्रदर्शन रुझान",
    "dashboard.details": "विवरण",
    "dashboard.aiInsights": "AI सुझाव",
    "dashboard.grades": "अंक",
    "dashboard.leave": "छुट्टी",
    
    // Student
    "student.rollNo": "रोल नंबर",
    "student.class": "कक्षा",
    "student.section": "सेक्शन",
    
    // Attendance
    "attendance.title": "उपस्थिति",
    "attendance.monthly": "मासिक विवरण",
    "attendance.recent": "हाल के रिकॉर्ड",
    
    // Homework
    "homework.title": "गृहकार्य और असाइनमेंट",
    "homework.pending": "बाकी",
    "homework.overdue": "समय समाप्त",
    "homework.all": "सभी",
    "homework.homework": "गृहकार्य",
    "homework.assignments": "असाइनमेंट",
    "homework.done": "पूर्ण",
    "homework.dueToday": "आज तक",
    "homework.dueTomorrow": "कल तक",
    "homework.submitted": "जमा किया",
    
    // Leave
    "leave.title": "छुट्टी आवेदन",
    "leave.newApplication": "नया आवेदन",
    "leave.leaveType": "छुट्टी का प्रकार",
    "leave.selectType": "छुट्टी का प्रकार चुनें",
    "leave.fromDate": "से तारीख",
    "leave.toDate": "तक तारीख",
    "leave.reason": "कारण",
    "leave.enterReason": "छुट्टी का कारण लिखें...",
    "leave.submit": "आवेदन भेजें",
    "leave.submitting": "भेज रहे हैं...",
    "leave.history": "छुट्टी इतिहास",
    "leave.appliedOn": "आवेदन तारीख",
    "leave.approved": "मंजूर",
    "leave.rejected": "अस्वीकृत",
    "leave.pending": "प्रतीक्षित",
    "leave.sickLeave": "बीमारी छुट्टी",
    "leave.medical": "चिकित्सा",
    "leave.familyFunction": "पारिवारिक कार्यक्रम",
    "leave.personal": "व्यक्तिगत",
    "leave.emergency": "आपातकालीन",
    "leave.other": "अन्य",
    
    // AI Insights
    "ai.title": "AI सुझाव",
    "ai.riskAnalysis": "जोखिम विश्लेषण",
    "ai.lowRisk": "कम जोखिम",
    "ai.mediumRisk": "मध्यम जोखिम",
    "ai.highRisk": "उच्च जोखिम",
    "ai.personalizedTips": "व्यक्तिगत सुझाव",
    "ai.predictions": "भविष्यवाणी",
    
    // Notifications
    "notifications.title": "सूचनाएं",
    "notifications.markAllRead": "सभी पढ़ा करें",
    "notifications.noNotifications": "कोई सूचना नहीं",
    
    // Settings
    "settings.title": "सेटिंग्स",
    "settings.profile": "प्रोफाइल",
    "settings.editProfile": "प्रोफाइल संपादित करें",
    "settings.language": "भाषा",
    "settings.selectLanguage": "भाषा चुनें",
    "settings.notifications": "सूचनाएं",
    "settings.pushNotifications": "पुश सूचनाएं",
    "settings.emailAlerts": "ईमेल सूचनाएं",
    "settings.darkMode": "डार्क मोड",
    "settings.help": "सहायता",
    "settings.logout": "लॉगआउट",
    "settings.version": "वर्जन",
    
    // Common
    "common.select": "चुनें",
    "common.save": "सहेजें",
    "common.cancel": "रद्द करें",
    "common.loading": "लोड हो रहा है...",
    "common.error": "त्रुटि",
    "common.success": "सफल",
  },
  mr: {
    // Navigation
    "nav.home": "होम",
    "nav.attendance": "उपस्थिती",
    "nav.homework": "गृहपाठ",
    "nav.ai": "AI",
    "nav.alerts": "सूचना",
    
    // Dashboard
    "dashboard.welcome": "स्वागत आहे,",
    "dashboard.title": "पालक डॅशबोर्ड",
    "dashboard.attendance": "उपस्थिती",
    "dashboard.performance": "कामगिरी",
    "dashboard.daysPresent": "दिवस उपस्थित",
    "dashboard.average": "सरासरी",
    "dashboard.attendanceOverview": "उपस्थिती आढावा",
    "dashboard.viewAll": "सर्व पहा",
    "dashboard.present": "उपस्थित",
    "dashboard.absent": "गैरहजर",
    "dashboard.late": "उशीर",
    "dashboard.performanceTrend": "कामगिरी ट्रेंड",
    "dashboard.details": "तपशील",
    "dashboard.aiInsights": "AI सूचना",
    "dashboard.grades": "गुण",
    "dashboard.leave": "रजा",
    
    // Student
    "student.rollNo": "रोल नंबर",
    "student.class": "वर्ग",
    "student.section": "तुकडी",
    
    // Attendance
    "attendance.title": "उपस्थिती",
    "attendance.monthly": "मासिक तपशील",
    "attendance.recent": "अलीकडील नोंदी",
    
    // Homework
    "homework.title": "गृहपाठ आणि असाइनमेंट",
    "homework.pending": "बाकी",
    "homework.overdue": "वेळ संपली",
    "homework.all": "सर्व",
    "homework.homework": "गृहपाठ",
    "homework.assignments": "असाइनमेंट",
    "homework.done": "पूर्ण",
    "homework.dueToday": "आज पर्यंत",
    "homework.dueTomorrow": "उद्या पर्यंत",
    "homework.submitted": "सबमिट केले",
    
    // Leave
    "leave.title": "रजा अर्ज",
    "leave.newApplication": "नवीन अर्ज",
    "leave.leaveType": "रजेचा प्रकार",
    "leave.selectType": "रजेचा प्रकार निवडा",
    "leave.fromDate": "पासून तारीख",
    "leave.toDate": "पर्यंत तारीख",
    "leave.reason": "कारण",
    "leave.enterReason": "रजेचे कारण लिहा...",
    "leave.submit": "अर्ज सबमिट करा",
    "leave.submitting": "सबमिट होत आहे...",
    "leave.history": "रजा इतिहास",
    "leave.appliedOn": "अर्ज तारीख",
    "leave.approved": "मंजूर",
    "leave.rejected": "नाकारले",
    "leave.pending": "प्रलंबित",
    "leave.sickLeave": "आजारी रजा",
    "leave.medical": "वैद्यकीय",
    "leave.familyFunction": "कौटुंबिक कार्यक्रम",
    "leave.personal": "वैयक्तिक",
    "leave.emergency": "आणीबाणी",
    "leave.other": "इतर",
    
    // AI Insights
    "ai.title": "AI सूचना",
    "ai.riskAnalysis": "जोखीम विश्लेषण",
    "ai.lowRisk": "कमी जोखीम",
    "ai.mediumRisk": "मध्यम जोखीम",
    "ai.highRisk": "उच्च जोखीम",
    "ai.personalizedTips": "वैयक्तिक टिप्स",
    "ai.predictions": "अंदाज",
    
    // Notifications
    "notifications.title": "सूचना",
    "notifications.markAllRead": "सर्व वाचले",
    "notifications.noNotifications": "सूचना नाही",
    
    // Settings
    "settings.title": "सेटिंग्ज",
    "settings.profile": "प्रोफाइल",
    "settings.editProfile": "प्रोफाइल संपादित करा",
    "settings.language": "भाषा",
    "settings.selectLanguage": "भाषा निवडा",
    "settings.notifications": "सूचना",
    "settings.pushNotifications": "पुश सूचना",
    "settings.emailAlerts": "ईमेल सूचना",
    "settings.darkMode": "डार्क मोड",
    "settings.help": "मदत",
    "settings.logout": "लॉगआउट",
    "settings.version": "आवृत्ती",
    
    // Common
    "common.select": "निवडा",
    "common.save": "जतन करा",
    "common.cancel": "रद्द करा",
    "common.loading": "लोड होत आहे...",
    "common.error": "त्रुटी",
    "common.success": "यशस्वी",
  },
};

const languageNames: Record<Language, string> = {
  en: "English",
  hi: "हिंदी",
  mr: "मराठी",
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem("app-language");
    return (saved as Language) || "en";
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("app-language", lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}

export { languageNames };
