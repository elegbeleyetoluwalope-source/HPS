var _cpData = {"cbc": {"label": "CBC / KICD", "topics": ["Competency Strands", "Strand Units", "Formative Assessment", "Learning Areas", "Holistic Development Outcomes"]}, "kcpe": {"label": "KCPE Preparation", "topics": ["English Language", "Mathematics", "Kiswahili", "Integrated Science", "Social Studies", "Creative Arts & CRE/IRE"]}, "kcse": {"label": "KCSE Preparation", "topics": ["Mathematics", "English", "Kiswahili", "Physics", "Chemistry", "Biology", "History & Government", "Geography", "Business Studies", "Computer Studies"]}, "g19": {"label": "Grade 1-9 (CBC)", "topics": ["Lower Primary (Gr 1-3)", "Upper Primary (Gr 4-6)", "Junior Secondary (Gr 7-9)", "KPSEA Assessment Prep", "All CBC Learning Areas"]}, "f14": {"label": "Form 1-4", "topics": ["All KCSE Core Subjects", "Elective Subjects", "KICD National Syllabus", "Exam Technique & Past Papers"]}, "alevel": {"label": "A-Level (Kenya)", "topics": ["Sciences: PCM, PCB", "Arts: HEL, HEG", "Business & Economics", "General Studies", "University Entry Prep"]}, "kisw": {"label": "Kiswahili", "topics": ["Lugha (Language)", "Fasihi Simulizi (Oral Literature)", "Uandishi (Writing)", "Insha", "Mashairi (Poetry)"]}, "sci": {"label": "Sciences", "topics": ["Physics", "Chemistry", "Biology", "Integrated Science (CBC)", "Practical Lab Techniques"]}, "math": {"label": "Mathematics", "topics": ["Algebra & Calculus", "Pure Mathematics", "Statistics", "Applied Mathematics", "Further Mathematics (A-Level)"]}};
function toggleCurricPill(btn,key){
  var panel=document.getElementById("cpill-panel");
  var btns=document.querySelectorAll(".cpill");
  if(btn.classList.contains("active")){
    btn.classList.remove("active");
    panel.style.display="none";
    return;
  }
  btns.forEach(function(b){b.classList.remove("active");});
  btn.classList.add("active");
  var d=_cpData[key];
  if(!d){panel.style.display="none";return;}
  var topics=d.topics.map(function(t,i){
    return '<span class="cpill-topic" style="animation-delay:'+( i*0.06)+'s">'+t+'</span>';
  }).join("");
  panel.innerHTML='<div class="cpill-panel-title">'+d.label+'</div><div class="cpill-topics">'+topics+'</div>';
  panel.style.display="block";
}
