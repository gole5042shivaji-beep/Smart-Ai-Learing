/* ============================================================
   AI Ready Learning App - मुख्य logic
   (हे src/app.js आहे — esbuild ने बंडल होऊन www/script.js तयार होते.
    थेट www/script.js एडिट करू नका, ते आपोआप generate होते.)
   ============================================================ */

import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

let currentStudent = null;   // सध्या लॉगिन असलेला विद्यार्थी
let quizScore = 0;
const PASS_MARKS = 6;
const TOTAL_QUESTIONS = 10;

/* ---------- प्रश्न-संच (Pool) — यातून प्रत्येक विद्यार्थ्याला
   वेगवेगळे 10 प्रश्न + वेगळ्या क्रमाने पर्याय (random) मिळतात.
   गरजेनुसार अजून प्रश्न वाढवू शकता. ---------- */
const quizPool = [
  // --- सर्वसाधारण AI ---
  { q: "AI म्हणजे काय?", options: ["Artificial Intelligence", "Automatic Internet", "Advanced Instruction", "Android Interface"], answer: 0 },
  { q: "AI Tool वापरताना 'Prompt' म्हणजे काय?", options: ["सॉफ्टवेअरचे नाव", "AI ला दिलेली सूचना/प्रश्न", "इंटरनेट स्पीड", "कॉम्प्युटरचा भाग"], answer: 1 },
  { q: "AI टूल्स वापरण्याचा मुख्य फायदा काय?", options: ["वेळ वाया जातो", "काम जलद व सोपे होते", "इंटरनेट बंद होते", "काहीच फायदा नाही"], answer: 1 },
  { q: "AI Tools वापरताना कोणती काळजी घ्यावी?", options: ["चुकीची माहिती न तपासता वापरणे", "आउटपुट तपासून व समजून वापरणे", "पूर्णपणे कॉपी-पेस्ट करणे", "काहीही काळजी नको"], answer: 1 },
  { q: "विद्यार्थ्यांसाठी AI Tools चा उपयोग कशासाठी होऊ शकतो?", options: ["अभ्यासात मदत व नवीन कल्पना मिळवण्यासाठी", "फक्त गेम खेळण्यासाठी", "वेळ वाया घालवण्यासाठी", "काहीच उपयोग नाही"], answer: 0 },
  { q: "AI Tool चा वापर जबाबदारीने करणे का महत्त्वाचे आहे?", options: ["गरज नाही", "चुकीचा वापर टाळण्यासाठी व नैतिकता राखण्यासाठी", "फक्त मजेसाठी", "काही उपयोग नाही"], answer: 1 },

  // --- ChatGPT ---
  { q: "ChatGPT हे कोणत्या प्रकारचे AI Tool आहे?", options: ["इमेज एडिटिंग टूल", "टेक्स्ट/चॅट आधारित AI असिस्टंट", "व्हिडिओ एडिटिंग टूल", "गेम"], answer: 1 },
  { q: "ChatGPT कोणत्या कंपनीने बनवले आहे?", options: ["Google", "Microsoft", "OpenAI", "Meta"], answer: 2 },
  { q: "ChatGPT चा उपयोग प्रामुख्याने कशासाठी होतो?", options: ["फक्त फोटो काढण्यासाठी", "प्रश्नोत्तरे, लेखन व संभाषणासाठी", "गाणी बनवण्यासाठी", "व्हिडिओ एडिटिंगसाठी"], answer: 1 },

  // --- Gemini ---
  { q: "Gemini हे AI Tool कोणत्या कंपनीचे आहे?", options: ["Google", "OpenAI", "Amazon", "Adobe"], answer: 0 },
  { q: "Gemini चा एक विशेष फायदा काय आहे?", options: ["फक्त गाणी तयार करते", "Google च्या इतर सेवांशी (Docs/Gmail) जोडलेले आहे", "फक्त फोटो एडिट करते", "इंटरनेटशिवाय चालते"], answer: 1 },

  // --- Copilot ---
  { q: "GitHub Copilot हे टूल कशासाठी प्रसिद्ध आहे?", options: ["गाणी बनवण्यासाठी", "कोडिंगमध्ये मदत करण्यासाठी", "व्हिडिओ बनवण्यासाठी", "फोटो एडिट करण्यासाठी"], answer: 1 },
  { q: "Microsoft Copilot कोणत्या कंपनीचे AI Tool आहे?", options: ["Google", "Microsoft", "Meta", "OpenAI"], answer: 1 },

  // --- Canva AI ---
  { q: "Canva AI चा मुख्य उपयोग काय आहे?", options: ["डिझाईन व ग्राफिक्स सहज तयार करणे", "कोड लिहिणे", "गाणी तयार करणे", "व्हिडिओ कॉल करणे"], answer: 0 },
  { q: "Canva AI कोणासाठी उपयुक्त आहे?", options: ["फक्त प्रोफेशनल डिझायनर्ससाठी", "डिझाईनचा अनुभव नसलेल्यांसाठीही सोपे", "फक्त फोटोग्राफर्ससाठी", "फक्त गायकांसाठी"], answer: 1 },

  // --- Gamma ---
  { q: "Gamma हे AI Tool प्रामुख्याने कशासाठी वापरले जाते?", options: ["प्रेझेंटेशन/स्लाईड्स झटपट तयार करण्यासाठी", "गाणी बनवण्यासाठी", "कोड लिहिण्यासाठी", "फोटो एडिट करण्यासाठी"], answer: 0 },

  // --- NotebookLM ---
  { q: "NotebookLM चा उपयोग कशासाठी होतो?", options: ["आपल्या स्वतःच्या दस्तऐवजांमधून (documents) माहिती व सारांश काढण्यासाठी", "गाणी बनवण्यासाठी", "फोटो काढण्यासाठी", "गेम खेळण्यासाठी"], answer: 0 },
  { q: "NotebookLM हे कोणत्या कंपनीचे टूल आहे?", options: ["Google", "Microsoft", "Adobe", "Amazon"], answer: 0 },

  // --- Perplexity ---
  { q: "Perplexity AI ला कशासाठी ओळखले जाते?", options: ["संगीत निर्मितीसाठी", "स्त्रोतांसह (sources/citations) खात्रीशीर उत्तरे व शोध देण्यासाठी", "व्हिडिओ एडिटिंगसाठी", "फक्त गेमसाठी"], answer: 1 },

  // --- Suno ---
  { q: "Suno हे AI Tool कशासाठी वापरले जाते?", options: ["AI च्या मदतीने गाणी/संगीत तयार करण्यासाठी", "कोड लिहिण्यासाठी", "फोटो एडिट करण्यासाठी", "प्रेझेंटेशन बनवण्यासाठी"], answer: 0 },

  // --- Kling ---
  { q: "Kling AI कशासाठी वापरले जाते?", options: ["टेक्स्ट/फोटोपासून AI व्हिडिओ तयार करण्यासाठी", "गाणी ऐकण्यासाठी", "ईमेल पाठवण्यासाठी", "स्प्रेडशीट बनवण्यासाठी"], answer: 0 },

  // --- Midjourney ---
  { q: "खालीलपैकी कोणते AI इमेज जनरेशन टूल आहे?", options: ["Midjourney", "MS Word", "Excel", "Notepad"], answer: 0 },
  { q: "Midjourney वापरून काय तयार करता येते?", options: ["फक्त गाणी", "टेक्स्ट वर्णनावरून सुंदर AI इमेजेस", "स्प्रेडशीट", "व्हिडिओ कॉल्स"], answer: 1 },

  // --- मिश्र/तुलनात्मक ---
  { q: "प्रेझेंटेशन/स्लाईड्स झटपट तयार करण्यासाठी कोणते टूल योग्य आहे?", options: ["Gamma", "Suno", "Kling", "Perplexity"], answer: 0 },
  { q: "आपल्या स्वतःच्या नोट्स/PDF मधून अभ्यासासाठी सारांश हवा असल्यास कोणते टूल वापराल?", options: ["Midjourney", "NotebookLM", "Suno", "Kling"], answer: 1 },
  { q: "फक्त टेक्स्टवरून सुंदर चित्र/इमेज हवी असल्यास कोणते टूल उपयोगी आहे?", options: ["Midjourney", "Copilot", "Perplexity", "Gamma"], answer: 0 },
  { q: "AI च्या मदतीने कोडिंगमध्ये सूचना (suggestions) हव्या असल्यास कोणते टूल वापराल?", options: ["Canva AI", "GitHub Copilot", "Suno", "Kling"], answer: 1 },
  { q: "स्त्रोतांसह (citation) खात्रीशीर माहिती/शोध हवा असल्यास कोणते टूल उपयुक्त आहे?", options: ["Perplexity", "Suno", "Midjourney", "Canva AI"], answer: 0 },
  { q: "टेक्स्ट/फोटोपासून व्हिडिओ तयार करायचा असल्यास कोणते टूल वापराल?", options: ["Kling", "NotebookLM", "Copilot", "Gamma"], answer: 0 }
];

/* Fisher-Yates shuffle */
function shuffleArray(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* pool मधून random 10 प्रश्न निवडणे + प्रत्येक प्रश्नाचे पर्यायही shuffle करणे */
function generateRandomQuiz() {
  const chosen = shuffleArray(quizPool).slice(0, TOTAL_QUESTIONS);
  return chosen.map(item => {
    const optionsWithIndex = item.options.map((opt, idx) => ({ opt, isCorrect: idx === item.answer }));
    const shuffledOptions = shuffleArray(optionsWithIndex);
    return {
      q: item.q,
      options: shuffledOptions.map(o => o.opt),
      answer: shuffledOptions.findIndex(o => o.isCorrect)
    };
  });
}

let activeQuiz = []; // सध्या विद्यार्थ्यासमोर असलेली (random) प्रश्नमालिका

/* ============================================================
   0) STORAGE HELPERS
   सर्व नोंदणीकृत विद्यार्थी "students" या key खाली array स्वरूपात
   साठवले जातात. हे फक्त याच फोनवर साठवले जाते (सर्व्हर नाही).
   ============================================================ */
function getStudents() {
  try { return JSON.parse(localStorage.getItem("students")) || []; }
  catch (e) { return []; }
}
function saveStudents(list) {
  try { localStorage.setItem("students", JSON.stringify(list)); } catch (e) {}
}
function setSession(mobile) {
  try { localStorage.setItem("session_mobile", mobile); } catch (e) {}
}
function clearSession() {
  try { localStorage.removeItem("session_mobile"); } catch (e) {}
}
function getSessionMobile() {
  try { return localStorage.getItem("session_mobile"); } catch (e) { return null; }
}

/* ============================================================
   1) SCREEN NAVIGATION
   ============================================================ */
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
  document.getElementById("navLoginBtn").style.display =
    (id === "screen-register" || id === "screen-login") ? "inline-block" : "none";
}

/* ============================================================
   2) CATEGORY BUTTON SELECT (School / College / Other)
   ============================================================ */
let selectedCategory = "";
function selectCategory(btn) {
  document.querySelectorAll(".cat-btn").forEach(b => b.classList.remove("selected"));
  btn.classList.add("selected");
  selectedCategory = btn.getAttribute("data-value");
}

/* ============================================================
   3) REGISTRATION
   ============================================================ */
function registerStudent() {
  const name = document.getElementById("regName").value.trim();
  const district = document.getElementById("regDistrict").value;
  const mobile = document.getElementById("regMobile").value.trim();
  const password = document.getElementById("regPassword").value;
  const password2 = document.getElementById("regPassword2").value;
  const agree = document.getElementById("regAgree").checked;
  const errBox = document.getElementById("regError");

  if (!name) { errBox.textContent = "कृपया पूर्ण नाव टाका."; return; }
  if (!district) { errBox.textContent = "कृपया जिल्हा निवडा."; return; }
  if (!selectedCategory) { errBox.textContent = "कृपया Category निवडा."; return; }
  if (!/^[6-9]\d{9}$/.test(mobile)) { errBox.textContent = "कृपया वैध 10 अंकी मोबाईल नंबर टाका."; return; }
  if (password.length < 6) { errBox.textContent = "पासवर्ड किमान 6 अक्षरी असावा."; return; }
  if (password !== password2) { errBox.textContent = "दोन्ही पासवर्ड जुळत नाहीत."; return; }
  if (!agree) { errBox.textContent = "पुढे जाण्यासाठी कृपया अटींना सहमती द्या."; return; }

  const students = getStudents();
  if (students.some(s => s.mobile === mobile)) {
    errBox.textContent = "हा मोबाईल नंबर आधीच नोंदणीकृत आहे. कृपया लॉगिन करा.";
    return;
  }
  errBox.textContent = "";

  const newStudent = {
    name, district, category: selectedCategory, mobile, password,
    videoWatched: false, quizScore: null, registeredAt: new Date().toISOString()
  };
  students.push(newStudent);
  saveStudents(students);
  setSession(mobile);
  currentStudent = newStudent;

  document.getElementById("videoWelcomeName").textContent = name;
  startVideoPlaylist();
  showScreen("screen-video");
}

/* ============================================================
   4) LOGIN
   ============================================================ */
function loginStudent() {
  const mobile = document.getElementById("loginMobile").value.trim();
  const password = document.getElementById("loginPassword").value;
  const errBox = document.getElementById("loginError");

  if (!/^[6-9]\d{9}$/.test(mobile)) { errBox.textContent = "कृपया वैध 10 अंकी मोबाईल नंबर टाका."; return; }
  if (!password) { errBox.textContent = "कृपया पासवर्ड टाका."; return; }

  const students = getStudents();
  const found = students.find(s => s.mobile === mobile && s.password === password);
  if (!found) {
    errBox.textContent = "मोबाईल नंबर किंवा पासवर्ड चुकीचा आहे.";
    return;
  }
  errBox.textContent = "";
  setSession(mobile);
  currentStudent = found;
  resumeAfterLogin();
}

function logoutStudent() {
  clearSession();
  currentStudent = null;
  document.getElementById("loginMobile").value = "";
  document.getElementById("loginPassword").value = "";
  showScreen("screen-login");
}

/* लॉगिन झाल्यावर विद्यार्थी आधी कुठपर्यंत पोहोचला होता तिथे घेऊन जाणे */
function resumeAfterLogin() {
  document.getElementById("videoWelcomeName").textContent = currentStudent.name;
  if (currentStudent.quizScore !== null) {
    quizScore = currentStudent.quizScore;
    showResult();
  } else if (currentStudent.videoWatched) {
    goToQuiz();
  } else {
    startVideoPlaylist();
    showScreen("screen-video");
  }
}

/* अ‍ॅप पुन्हा उघडल्यास आधीच लॉगिन असलेल्या विद्यार्थ्याला परत आत घेणे */
window.addEventListener("DOMContentLoaded", () => {
  const savedMobile = getSessionMobile();
  if (savedMobile) {
    const students = getStudents();
    const found = students.find(s => s.mobile === savedMobile);
    if (found) {
      currentStudent = found;
      resumeAfterLogin();
      return;
    }
  }
  showScreen("screen-register");
});

/* ============================================================
   5) VIDEO SCREEN — एकापाठोपाठ एक (Playlist)
   ============================================================ */

/* ---------- व्हिडिओ यादी — इथे तुमचे 4-5 (किंवा जास्त) YouTube
   व्हिडिओ ID व त्यांची लांबी (सेकंदात) टाका. क्रमानेच चालतील. ----------
   YouTube लिंकमधून ID कसा काढायचा:
   https://www.youtube.com/watch?v=ABC12345678  →  ID = ABC12345678
   https://www.youtube.com/shorts/ABC12345678   →  ID = ABC12345678
   ------------------------------------------------------------- */
const videoPlaylist = [
  { id: "FngSB0Raiis", seconds: 100, title: "भाग 1" },
  // { id: "दुसऱ्या_व्हिडिओचा_ID", seconds: 120, title: "भाग 2" },
  // { id: "तिसऱ्या_व्हिडिओचा_ID", seconds: 95,  title: "भाग 3" },
  // { id: "चौथ्या_व्हिडिओचा_ID",  seconds: 110, title: "भाग 4" },
  // { id: "पाचव्या_व्हिडिओचा_ID", seconds: 130, title: "भाग 5" },
];

let currentVideoIndex = 0;
let videoUnlockTimer = null;

function loadVideo(index) {
  const video = videoPlaylist[index];
  const iframe = document.getElementById("ytPlayer");
  // autoplay=1 & mute=1 ठेवल्याने मोबाईलवरही व्हिडिओ आपोआप सुरू होतो
  iframe.src = `https://www.youtube.com/embed/${video.id}?enablejsapi=1&autoplay=1&mute=1`;

  document.getElementById("videoProgress").textContent =
    `व्हिडिओ ${index + 1} / ${videoPlaylist.length}${video.title ? " — " + video.title : ""}`;
}

function startVideoPlaylist() {
  currentVideoIndex = 0;
  document.getElementById("videoNextBtn").disabled = true;
  loadVideo(currentVideoIndex);
  runVideoTimer();
}

function runVideoTimer() {
  clearTimeout(videoUnlockTimer);
  const video = videoPlaylist[currentVideoIndex];
  document.getElementById("videoHint").textContent =
    `सध्या "${video.title || ('व्हिडिओ ' + (currentVideoIndex + 1))}" चालू आहे — पूर्ण झाल्यावर पुढचा आपोआप सुरू होईल.`;

  videoUnlockTimer = setTimeout(() => {
    if (currentVideoIndex < videoPlaylist.length - 1) {
      // पुढचा व्हिडिओ आपोआप सुरू करणे
      currentVideoIndex++;
      loadVideo(currentVideoIndex);
      runVideoTimer();
    } else {
      // सर्व व्हिडिओ पूर्ण झाले
      document.getElementById("videoNextBtn").disabled = false;
      document.getElementById("videoHint").textContent = "छान! सर्व व्हिडिओ पूर्ण झाले, आता तुम्ही पुढे जाऊ शकता.";
    }
  }, video.seconds * 1000);
}

function markVideoWatched() {
  clearTimeout(videoUnlockTimer);
  document.getElementById("videoNextBtn").disabled = false;
  document.getElementById("videoHint").textContent = "सर्व व्हिडिओ पूर्ण पाहिले असे नोंदवले गेले.";
}

function goToQuiz() {
  updateCurrentStudent({ videoWatched: true });
  activeQuiz = generateRandomQuiz();
  renderQuiz();
  showScreen("screen-quiz");
}

/* ============================================================
   6) QUIZ SCREEN
   ============================================================ */
function renderQuiz() {
  const container = document.getElementById("quizContainer");
  container.innerHTML = "";
  activeQuiz.forEach((item, qIndex) => {
    const block = document.createElement("div");
    block.className = "q-block";

    const title = document.createElement("div");
    title.className = "q-title";
    title.textContent = `${qIndex + 1}. ${item.q}`;
    block.appendChild(title);

    item.options.forEach((opt, oIndex) => {
      const label = document.createElement("label");
      label.className = "q-option";
      label.innerHTML = `
        <input type="radio" name="q${qIndex}" value="${oIndex}">
        <span>${opt}</span>
      `;
      block.appendChild(label);
    });

    container.appendChild(block);
  });
}

function submitQuiz() {
  let score = 0;
  let unanswered = 0;

  activeQuiz.forEach((item, qIndex) => {
    const selected = document.querySelector(`input[name="q${qIndex}"]:checked`);
    if (!selected) { unanswered++; return; }
    if (parseInt(selected.value, 10) === item.answer) score++;
  });

  const errBox = document.getElementById("quizError");
  if (unanswered > 0) {
    errBox.textContent = `कृपया सर्व ${TOTAL_QUESTIONS} प्रश्नांची उत्तरे द्या. (${unanswered} प्रश्न बाकी आहेत)`;
    return;
  }
  errBox.textContent = "";

  quizScore = score;
  updateCurrentStudent({ quizScore: score });
  showResult();
}

function retryQuiz() {
  updateCurrentStudent({ quizScore: null });
  activeQuiz = generateRandomQuiz();
  showScreen("screen-quiz");
  renderQuiz();
}

/* सध्या लॉगिन विद्यार्थ्याची माहिती अद्ययावत करून साठवणे */
function updateCurrentStudent(changes) {
  if (!currentStudent) return;
  Object.assign(currentStudent, changes);
  const students = getStudents();
  const idx = students.findIndex(s => s.mobile === currentStudent.mobile);
  if (idx !== -1) {
    students[idx] = currentStudent;
    saveStudents(students);
  }
}

/* ============================================================
   7) RESULT SCREEN
   ============================================================ */
function showResult() {
  document.getElementById("resultScore").textContent =
    `तुम्हाला ${TOTAL_QUESTIONS} पैकी ${quizScore} गुण मिळाले.`;

  const passBlock = document.getElementById("resultPassBlock");
  const failBlock = document.getElementById("resultFailBlock");

  if (quizScore >= PASS_MARKS) {
    document.getElementById("resultTitle").textContent = "अभिनंदन! तुम्ही उत्तीर्ण झालात 🎉";
    passBlock.style.display = "block";
    failBlock.style.display = "none";
  } else {
    document.getElementById("resultTitle").textContent = "थोडक्यात राहिले!";
    passBlock.style.display = "none";
    failBlock.style.display = "block";
  }
  showScreen("screen-result");
}

/* ============================================================
   8) CERTIFICATE PDF GENERATION (jsPDF) - Professional Design
   ============================================================ */
async function generateCertificate() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  const pageWidth = doc.internal.pageSize.getWidth();   // 297
  const pageHeight = doc.internal.pageSize.getHeight(); // 210
  const cx = pageWidth / 2;

  // ---------- रंग पॅलेट ----------
  const NAVY   = [22, 34, 74];
  const NAVY2  = [40, 55, 105];
  const GOLD   = [196, 148, 60];
  const GOLD2  = [224, 178, 96];
  const GREY   = [95, 100, 115];
  const CREAM  = [252, 250, 245];

  const today = new Date();
  const dateStr = today.toLocaleDateString("en-GB");
  const certId = "AIR-" + (currentStudent.mobile || "0000000000").slice(-6) +
                 "-" + today.getFullYear() +
                 String(today.getMonth() + 1).padStart(2, "0") +
                 String(today.getDate()).padStart(2, "0");

  /* ---------- बॅकग्राउंड ---------- */
  doc.setFillColor(...CREAM);
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  /* ---------- outer border (double line, gold + navy) ---------- */
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(2.2);
  doc.rect(7, 7, pageWidth - 14, pageHeight - 14);

  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.6);
  doc.rect(11, 11, pageWidth - 22, pageHeight - 22);

  doc.setDrawColor(...GOLD2);
  doc.setLineWidth(0.3);
  doc.rect(14, 14, pageWidth - 28, pageHeight - 28);

  /* ---------- कोपऱ्यातील सजावटीचे चौकोन ---------- */
  const cornerSize = 12;
  [[14, 14], [pageWidth - 14, 14], [14, pageHeight - 14], [pageWidth - 14, pageHeight - 14]]
    .forEach(([x, y]) => {
      doc.setDrawColor(...GOLD);
      doc.setLineWidth(1);
      doc.line(x, y, x + (x < cx ? cornerSize : -cornerSize), y);
      doc.line(x, y, x, y + (y < pageHeight / 2 ? cornerSize : -cornerSize));
    });

  /* ---------- वरचा बॅज / सील ---------- */
  const badgeY = 30;
  doc.setFillColor(...NAVY);
  doc.circle(cx, badgeY, 9, "F");
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.8);
  doc.circle(cx, badgeY, 9);
  doc.circle(cx, badgeY, 11.5);
  doc.setFont("times", "bolditalic");
  doc.setFontSize(11);
  doc.setTextColor(...GOLD2);
  doc.text("AI", cx, badgeY + 3, { align: "center" });

  /* ---------- शीर्षक ---------- */
  doc.setFont("times", "bold");
  doc.setFontSize(30);
  doc.setTextColor(...NAVY);
  doc.text("CERTIFICATE", cx, 55, { align: "center" });

  doc.setFont("times", "italic");
  doc.setFontSize(13);
  doc.setTextColor(...GOLD);
  doc.text("O F   A P P R E C I A T I O N", cx, 63, { align: "center" });

  // decorative line with diamond
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.5);
  doc.line(cx - 38, 68, cx - 6, 68);
  doc.line(cx + 6, 68, cx + 38, 68);
  doc.setFillColor(...GOLD);
  doc.triangle(cx - 2, 68, cx + 2, 68, cx, 65.5, "F");
  doc.triangle(cx - 2, 68, cx + 2, 68, cx, 70.5, "F");

  /* ---------- मजकूर ---------- */
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12.5);
  doc.setTextColor(...GREY);
  doc.text("This certificate is proudly presented to", cx, 82, { align: "center" });

  // विद्यार्थ्याचे नाव
  doc.setFont("times", "bolditalic");
  doc.setFontSize(27);
  doc.setTextColor(...NAVY2);
  const studentName = currentStudent.name || "Student Name";
  doc.text(studentName, cx, 98, { align: "center" });

  // नावाखालील अंडरलाइन
  const nameWidth = doc.getTextWidth(studentName);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.6);
  doc.line(cx - nameWidth / 2 - 6, 102, cx + nameWidth / 2 + 6, 102);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12.5);
  doc.setTextColor(...GREY);
  doc.text("for successfully completing the online masterclass on", cx, 112, { align: "center" });

  doc.setFont("times", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...GOLD);
  doc.text('"How to Use AI Tools"', cx, 122, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11.5);
  doc.setTextColor(...GREY);
  doc.text(
    `as part of the "AI Ready Maharashtra" campaign, scoring ${quizScore} out of ${TOTAL_QUESTIONS} in the assessment.`,
    cx, 130, { align: "center" }
  );

  /* ---------- तळाशी माहिती पट्टी ---------- */
  const infoY = 148;
  doc.setDrawColor(...GOLD2);
  doc.setLineWidth(0.3);
  doc.line(cx - 90, infoY, cx + 90, infoY);

  doc.setFontSize(9.5);
  doc.setTextColor(...GREY);
  doc.setFont("helvetica", "normal");
  doc.text(`District: ${currentStudent.district || "-"}`, cx - 90, infoY + 7, { align: "left" });
  doc.text(`Category: ${currentStudent.category || "-"}`, cx, infoY + 7, { align: "center" });
  doc.text(`Certificate ID: ${certId}`, cx + 90, infoY + 7, { align: "right" });

  /* ---------- सही ओळी ---------- */
  const sigY = 178;
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.4);

  doc.line(cx - 85, sigY, cx - 35, sigY);
  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  doc.setFont("helvetica", "bold");
  doc.text("Program Coordinator", cx - 60, sigY + 6, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...GREY);
  doc.text("AI Ready Maharashtra", cx - 60, sigY + 11, { align: "center" });

  doc.line(cx + 35, sigY, cx + 85, sigY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  doc.text("Date of Issue", cx + 60, sigY + 6, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...GREY);
  doc.text(dateStr, cx + 60, sigY + 11, { align: "center" });

  // मध्यभागी छोटा गोल शिक्का (ribbon-style)
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.7);
  doc.circle(cx, sigY - 3, 10);
  doc.setLineWidth(0.3);
  doc.circle(cx, sigY - 3, 7.5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(...GOLD);
  doc.text("AI READY", cx, sigY - 4, { align: "center" });
  doc.setFontSize(5.5);
  doc.text("VERIFIED", cx, sigY - 1, { align: "center" });

  /* ---------- footer ---------- */
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(150, 150, 150);
  doc.text(
    "This is a digitally generated certificate and does not require a physical signature.",
    cx, pageHeight - 16, { align: "center" }
  );

  const fileName = `Certificate_${(currentStudent.name || "student").replace(/\s+/g, "_")}.pdf`;

  /* ----------------------------------------------------------
     मोबाईल APK (Android) मध्ये:
     ब्राउझरसारखे थेट "Download" WebView मध्ये चालत नाही, म्हणून
     PDF आधी फोनवर (app च्या cache मध्ये) साठवले जाते आणि नंतर
     Android च्या "Share" पॅनलमधून विद्यार्थी ते Google Drive,
     Files ॲप, WhatsApp इ. मध्ये सेव्ह/शेअर करू शकतो.
     ---------------------------------------------------------- */
  if (Capacitor.isNativePlatform()) {
    try {
      showCertStatus("Certificate तयार करत आहे...");
      const base64Data = doc.output("datauristring").split(",")[1];

      await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Cache,
      });

      const fileInfo = await Filesystem.getUri({
        path: fileName,
        directory: Directory.Cache,
      });

      await Share.share({
        title: "AI Ready Certificate",
        text: `${currentStudent.name} यांचे AI Tools Certificate`,
        url: fileInfo.uri,
        dialogTitle: "Certificate सेव्ह किंवा शेअर करा",
      });

      showCertStatus("");
    } catch (err) {
      console.error("Certificate save/share error:", err);
      showCertStatus("Certificate सेव्ह करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.", true);
    }
  } else {
    // ब्राउझरमध्ये टेस्टिंग करताना (मोबाईल ॲपच्या आधी) सामान्य डाउनलोड
    doc.save(fileName);
  }
}

/* Certificate स्क्रीनवर छोटा status/error मेसेज दाखवण्यासाठी */
function showCertStatus(message, isError) {
  let el = document.getElementById("certStatus");
  if (!el) {
    el = document.createElement("p");
    el.id = "certStatus";
    el.className = "hint";
    document.getElementById("resultPassBlock").appendChild(el);
  }
  el.textContent = message || "";
  el.style.display = message ? "block" : "none";
  if (isError) {
    el.style.color = "#ff6b6b";
    el.style.background = "rgba(255,107,107,0.08)";
    el.style.borderColor = "rgba(255,107,107,0.3)";
  } else {
    el.style.color = "";
    el.style.background = "";
    el.style.borderColor = "";
  }
}

/* ============================================================
   HTML मधील onclick="..." यांना काम करण्यासाठी हे फंक्शन्स
   window वर उपलब्ध करून देणे आवश्यक आहे (esbuild bundle करते
   तेव्हा हे आपोआप global राहत नाहीत).
   ============================================================ */
window.showScreen = showScreen;
window.selectCategory = selectCategory;
window.registerStudent = registerStudent;
window.loginStudent = loginStudent;
window.logoutStudent = logoutStudent;
window.markVideoWatched = markVideoWatched;
window.goToQuiz = goToQuiz;
window.submitQuiz = submitQuiz;
window.retryQuiz = retryQuiz;
window.generateCertificate = generateCertificate;
