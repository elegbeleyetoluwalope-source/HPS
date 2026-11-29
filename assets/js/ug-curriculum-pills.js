var _cpData = {"uneb": {"label": "UNEB / MoES", "topics": ["Uganda National Curriculum", "NCDC Syllabi", "MoES Standards", "Assessment Frameworks", "Approved Textbooks"]}, "ple": {"label": "PLE Preparation", "topics": ["English Language", "Mathematics", "Social Studies", "Science", "Past Papers 2015-2024", "UNEB Marking Schemes"]}, "uce": {"label": "UCE Preparation", "topics": ["Mathematics", "English Language", "Physics", "Chemistry", "Biology", "History", "Geography", "CRE/IRE", "Commerce", "Agriculture"]}, "uace": {"label": "UACE Preparation", "topics": ["PCM (Physics, Chemistry, Maths)", "PCB (Physics, Chemistry, Biology)", "HEG (History, Economics, Geography)", "MEG (Maths, Economics, Geography)", "General Paper"]}, "p17": {"label": "Primary 1-7", "topics": ["Literacy & Numeracy (P.1-P.3)", "English Language", "Mathematics", "Science", "Social Studies", "Religious Education"]}, "s14": {"label": "S1-S4 (O-Level)", "topics": ["Core O-Level Subjects", "Elective Subjects", "UNEB O-Level Syllabus", "Marking Scheme Practice"]}, "s56": {"label": "S5-S6 (A-Level)", "topics": ["Subject Combinations", "General Paper", "UNEB A-Level Syllabus", "University Entry Preparation"]}, "sci": {"label": "Sciences", "topics": ["Physics", "Chemistry", "Biology", "Agriculture", "Computer Studies"]}, "math": {"label": "Mathematics", "topics": ["Pure Mathematics", "Applied Mathematics", "Statistics", "Further Mathematics (UACE)"]}};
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
