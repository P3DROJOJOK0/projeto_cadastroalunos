import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import { 
  getFirestore, collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, where 
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

// Configuração Firebase do Usuário
const firebaseConfig = {
  apiKey: "AIzaSyAERHYzEWscNO0nuyNxLFpK8UN_hXxMp_0",
  authDomain: "prejetosistemacadastroaluno.firebaseapp.com",
  projectId: "prejetosistemacadastroaluno",
  storageBucket: "prejetosistemacadastroaluno.firebasestorage.app",
  messagingSenderId: "373756543448",
  appId: "1:373756543448:web:7927bb15fd4d62a79e32ad"
};

// Inicialização do Firebase Firestore
let db, studentsCol;

try {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  studentsCol = collection(db, "alunos");
} catch (err) {
  alert("Erro ao conectar com o Firebase: " + err.message);
}

// Elementos do DOM
const form = document.getElementById("student-form");
const raInput = document.getElementById("ra");
const nomeInput = document.getElementById("nome");
const materiaInput = document.getElementById("materia");
const notaInput = document.getElementById("nota");
const mediaInput = document.getElementById("media");
const docIdInput = document.getElementById("doc-id");

const video = document.getElementById("webcam");
const photoPreview = document.getElementById("photo-preview");
const fileInput = document.getElementById("file-input");
const canvas = document.getElementById("canvas");

const btnUpload = document.getElementById("btn-upload");
const btnWebcam = document.getElementById("btn-webcam");
const btnCapture = document.getElementById("btn-capture");
const btnSave = document.getElementById("btn-save");
const btnUpdate = document.getElementById("btn-update");
const btnDelete = document.getElementById("btn-delete");
const btnSearch = document.getElementById("btn-search");
const btnReport = document.getElementById("btn-report");
const btnClear = document.getElementById("btn-clear");
const tableBody = document.getElementById("student-table-body");

let currentImageDataBase64 = null;
let mediaStream = null;

const DEFAULT_PHOTO = "https://via.placeholder.com/120?text=Sem+Foto";

// --- Lógica de Upload de Arquivo ---
btnUpload.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (event) => {
      currentImageDataBase64 = event.target.result;
      photoPreview.src = currentImageDataBase64;
      photoPreview.style.display = "block";
      video.style.display = "none";
      stopWebcam();
    };
    reader.readAsDataURL(file);
  }
});

// --- Lógica da Webcam ---
btnWebcam.addEventListener("click", async () => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert("Seu navegador não permite acessar a webcam. Abra o projeto via Live Server (http://localhost).");
    return;
  }

  try {
    video.muted = true;
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
      audio: false
    });

    video.srcObject = mediaStream;
    await video.play();

    video.style.display = "block";
    photoPreview.style.display = "none";
    btnCapture.style.display = "inline-block";
  } catch (err) {
    console.error("Erro Webcam:", err);
    alert("Erro ao ligar a webcam: " + err.message);
  }
});

btnCapture.addEventListener("click", () => {
  if (!mediaStream) return;

  canvas.width = video.videoWidth || 300;
  canvas.height = video.videoHeight || 300;
  const ctx = canvas.getContext("2d");
  
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  
  currentImageDataBase64 = canvas.toDataURL("image/jpeg");
  photoPreview.src = currentImageDataBase64;
  
  video.style.display = "none";
  photoPreview.style.display = "block";
  btnCapture.style.display = "none";
  stopWebcam();
});

function stopWebcam() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(track => track.stop());
    mediaStream = null;
  }
}

// --- Tratamento da Imagem (Salvamento Direto no Banco) ---
function getPhotoData() {
  return currentImageDataBase64 || DEFAULT_PHOTO;
}

// --- Operações CRUD ---

// 1. Cadastrar
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  
  btnSave.disabled = true;
  btnSave.textContent = "Cadastrando...";

  try {
    const ra = raInput.value.trim();
    const nome = nomeInput.value.trim();
    const materia = materiaInput.value.trim();
    const nota = parseFloat(notaInput.value) || 0;
    const mediaFinal = parseFloat(mediaInput.value) || 0;
    const fotoUrl = getPhotoData();

    await addDoc(studentsCol, {
      ra,
      nome,
      materia,
      nota,
      mediaFinal,
      fotoUrl,
      createdAt: new Date().toISOString()
    });

    alert("✅ Aluno cadastrado com sucesso!");
    resetForm();
    loadReport();
  } catch (error) {
    console.error("Erro no cadastro:", error);
    alert("❌ Erro ao cadastrar: " + error.message);
  } finally {
    btnSave.disabled = false;
    btnSave.textContent = "Cadastrar";
  }
});

// 2. Alterar
btnUpdate.addEventListener("click", async () => {
  const docId = docIdInput.value;
  if (!docId) return alert("Selecione um aluno para alterar.");

  try {
    const studentDoc = doc(db, "alunos", docId);

    await updateDoc(studentDoc, {
      ra: raInput.value.trim(),
      nome: nomeInput.value.trim(),
      materia: materiaInput.value.trim(),
      nota: parseFloat(notaInput.value) || 0,
      mediaFinal: parseFloat(mediaInput.value) || 0,
      fotoUrl: getPhotoData()
    });

    alert("✅ Dados atualizados com sucesso!");
    resetForm();
    loadReport();
  } catch (error) {
    alert("❌ Erro ao atualizar: " + error.message);
  }
});

// 3. Deletar
btnDelete.addEventListener("click", async () => {
  const docId = docIdInput.value;
  if (!docId) return alert("Selecione um aluno para deletar.");

  if (confirm("Deseja realmente excluir este aluno?")) {
    try {
      await deleteDoc(doc(db, "alunos", docId));
      alert("✅ Aluno excluído com sucesso!");
      resetForm();
      loadReport();
    } catch (error) {
      alert("❌ Erro ao excluir: " + error.message);
    }
  }
});

// 4. Consultar por RA
btnSearch.addEventListener("click", async () => {
  const ra = raInput.value.trim();
  if (!ra) return alert("Digite o RA para pesquisar.");

  try {
    const q = query(studentsCol, where("ra", "==", ra));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      alert("Nenhum aluno encontrado com o RA: " + ra);
      return;
    }

    querySnapshot.forEach((docSnap) => {
      fillForm(docSnap.id, docSnap.data());
    });
  } catch (error) {
    alert("❌ Erro na consulta: " + error.message);
  }
});

// 5. Relatório Geral
btnReport.addEventListener("click", loadReport);

async function loadReport() {
  try {
    const querySnapshot = await getDocs(studentsCol);
    tableBody.innerHTML = "";

    querySnapshot.forEach((docSnap) => {
      const student = docSnap.data();
      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td><img src="${student.fotoUrl || DEFAULT_PHOTO}" class="student-img" alt="Foto"></td>
        <td>${student.ra}</td>
        <td>${student.nome}</td>
        <td>${student.materia}</td>
        <td>${student.nota}</td>
        <td>${student.mediaFinal}</td>
        <td>
          <button type="button" class="btn-secondary btn-select" style="padding: 4px 8px; font-size:0.8rem;">Selecionar</button>
        </td>
      `;

      tr.querySelector(".btn-select").addEventListener("click", () => fillForm(docSnap.id, student));
      tableBody.appendChild(tr);
    });
  } catch (error) {
    console.error("Erro ao carregar relatório:", error);
  }
}

// Auxiliares
function fillForm(id, data) {
  docIdInput.value = id;
  raInput.value = data.ra || "";
  nomeInput.value = data.nome || "";
  materiaInput.value = data.materia || "";
  notaInput.value = data.nota ?? "";
  mediaInput.value = data.mediaFinal ?? "";
  currentImageDataBase64 = data.fotoUrl || DEFAULT_PHOTO;
  photoPreview.src = currentImageDataBase64;

  btnSave.style.display = "none";
  btnUpdate.style.display = "inline-block";
  btnDelete.style.display = "inline-block";
}

function resetForm() {
  form.reset();
  docIdInput.value = "";
  currentImageDataBase64 = null;
  photoPreview.src = DEFAULT_PHOTO;
  
  btnSave.style.display = "inline-block";
  btnUpdate.style.display = "none";
  btnDelete.style.display = "none";
  stopWebcam();
}

btnClear.addEventListener("click", resetForm);

// Carrega o relatório inicial
loadReport();