// === CÓDIGO DE OPERAÇÕES  ===
const operacoes = { };

let ultimaDataGerada = null;

function formatarData(d) {
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatarDataNome(d) {
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}-${month}`;
}

function gerarDados(dataInicial, numDias) {
  const resultado = [];
  let d = new Date(dataInicial);

  for (let i = 0; i < numDias; i++) {
    let jsDay = d.getDay();
    let diaSemana = jsDay === 0 ? 7 : jsDay;
    if (operacoes.hasOwnProperty(diaSemana)) {
      const ops = operacoes[diaSemana];
      const dataFormatada = formatarData(d);
      ops.forEach(op => {
        resultado.push({
          data: dataFormatada,
          turno: op.turno,
          operacao: op.operacao,
          realizada: op.realizada,
          observacoes: "",
          ba: ""
        });
      });
    }
    d.setDate(d.getDate() + 1);
  }
  ultimaDataGerada = new Date(d);
  ultimaDataGerada.setDate(ultimaDataGerada.getDate() - 1);
  return resultado;
}

// === RENDERIZAÇÃO COM CAMPOS EDITÁVEIS, ➕ e 🗑️ ===
function renderizarDados(dados) {
  const tbody = document.querySelector("#tabela tbody");
  tbody.innerHTML = "";
  dados.forEach((item, index) => {
    const tr = document.createElement("tr");

    // DATA
    const tdData = document.createElement("td");
    tdData.textContent = item.data;
    tr.appendChild(tdData);

    // TURNO
    const tdTurno = document.createElement("td");
    tdTurno.textContent = item.turno;
    tr.appendChild(tdTurno);

    // OPERAÇÃO (editável)
    const tdOperacao = document.createElement("td");
    const inputOperacao = document.createElement("input");
    inputOperacao.type = "text";
    inputOperacao.value = item.operacao || "";
    tdOperacao.appendChild(inputOperacao);
    tr.appendChild(tdOperacao);

    // REALIZADA (editável number, mas aceita placeholder texto)
     const tdRealizada = document.createElement("td");
    const inputRealizada = document.createElement("input");
    inputRealizada.type = "string";
    inputRealizada.value = item.realizada || "";
    tdRealizada.appendChild(inputRealizada);
    tr.appendChild(tdRealizada);

    // OBSERVAÇÕES
    const tdObs = document.createElement("td");
    const inputObs = document.createElement("input");
    inputObs.type = "text";
    inputObs.value = item.observacoes || "";
    tdObs.appendChild(inputObs);
    tr.appendChild(tdObs);

    // BA
    const tdBa = document.createElement("td");
    const inputBa = document.createElement("input");
    inputBa.type = "text";
    inputBa.value = item.ba || "";
    tdBa.appendChild(inputBa);
    tr.appendChild(tdBa);

    // AÇÕES (➕ e 🗑️)
    const tdAcoes = document.createElement("td");

    const btnAdd = document.createElement("button");
    btnAdd.textContent = "➕";
    btnAdd.className = "btn-add";
    btnAdd.title = "Adicionar ocorrência neste turno";
    btnAdd.onclick = () => {
      const novaLinha = {
        data: item.data,
        turno: item.turno,
        operacao: "",
        realizada: "",
        observacoes: "",
        ba: ""
      };
      dados.splice(index + 1, 0, novaLinha);
      renderizarDados(dados);
      salvarAtual(); 
    };

    const btnDel = document.createElement("button");
    btnDel.textContent = "🗑️";
    btnDel.className = "btn-del";
    btnDel.title = "Excluir esta linha";
    btnDel.onclick = () => {
      if (confirm("Tem certeza que deseja excluir esta linha?")) {
        dados.splice(index, 1);
        renderizarDados(dados);
        salvarAtual();
      }
    };

    tdAcoes.appendChild(btnAdd);
    tdAcoes.appendChild(btnDel);
    tr.appendChild(tdAcoes);

    tbody.appendChild(tr);
  });

  // Autosave debounced
  if (!tbody.dataset.autosaveAttached) {
    let timer = null;
    tbody.addEventListener("input", () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => salvarAtual(), 700);
    });
    tbody.dataset.autosaveAttached = "1";
  }
}

function coletarDadosTabela() {
  const trs = document.querySelectorAll("#tabela tbody tr");
  const dados = [];
  trs.forEach(tr => {
    const tds = tr.querySelectorAll("td");
    const realInput = tds[3].querySelector("input");
    const realizadaVal = realInput.value !== "" ? realInput.value : (realInput.placeholder || "");
    dados.push({
      data: tds[0].textContent,
      turno: tds[1].textContent,
      operacao: tds[2].querySelector("input").value,
      realizada: realizadaVal,
      observacoes: tds[4].querySelector("input").value,
      ba: tds[5].querySelector("input").value
    });
  });
  return dados;
}

function limparTabela() {
  document.querySelector("#tabela tbody").innerHTML = "";
}

// === IndexedDB ===
let db;
const request = indexedDB.open("PlanilhasDB", 1);

request.onupgradeneeded = e => {
  db = e.target.result;
  if (!db.objectStoreNames.contains("planilhas")) {
    db.createObjectStore("planilhas", { keyPath: "id", autoIncrement: true });
  }
};

request.onsuccess = e => {
  db = e.target.result;
  carregarAtual();
};

request.onerror = e => console.error("IndexedDB erro:", e);

// Salva a planilha em andamento (sempre id=1)
function salvarAtual() {
  const dados = coletarDadosTabela();
  const tx = db.transaction("planilhas", "readwrite");
  const store = tx.objectStore("planilhas");
  store.put({ id: 1, data: new Date().toLocaleString(), dados });
}

// Salva no histórico (cópia independente)
function salvarNoHistorico() {
  const dados = coletarDadosTabela();
  const tx = db.transaction("planilhas", "readwrite");
  const store = tx.objectStore("planilhas");
  store.add({ data: new Date().toLocaleString(), dados });
  alert("Planilha salva no histórico!");
}

// Carregar planilha atual
function carregarAtual() {
  const tx = db.transaction("planilhas", "readonly");
  const store = tx.objectStore("planilhas");
  const req = store.get(1);
  req.onsuccess = () => {
    if (req.result) {
      renderizarDados(req.result.dados);
    }
  };
}

// Listar histórico
function listarHistorico() {
  const tx = db.transaction("planilhas", "readonly");
  const store = tx.objectStore("planilhas");
  const req = store.getAll();
  req.onsuccess = () => {
    const lista = document.getElementById("lista-historico");
    lista.innerHTML = "";
    const resultados = req.result.filter(p => p.id !== 1).sort((a, b) => b.id - a.id);
    resultados.forEach(p => {
      const li = document.createElement("li");
      li.textContent = `ID ${p.id} - ${p.data}`;
      li.onclick = () => { limparTabela(); renderizarDados(p.dados); };
      lista.appendChild(li);
    });
    document.getElementById("historico").classList.remove("hidden");
  };
}

function fecharHistorico() {
  document.getElementById("historico").classList.add("hidden");
}

// === BOTÕES ===
document.getElementById("btn-gerar-5").addEventListener("click", () => {
  const existentes = coletarDadosTabela();
  if (existentes.length > 0) {
    if (!confirm("Já existe uma planilha. Deseja substituir por nova?")) return;
  }
  limparTabela();
  const hoje = new Date();
  const dados = gerarDados(hoje, 5);
  renderizarDados(dados);
  salvarAtual();
});

document.getElementById("btn-gerar-mais-5").addEventListener("click", () => {
  const existentes = coletarDadosTabela();
  let dataBase = ultimaDataGerada ? new Date(ultimaDataGerada) : new Date();
  dataBase.setDate(dataBase.getDate() + 1);
  const novos = gerarDados(dataBase, 5);
  const todos = [...existentes, ...novos];
  renderizarDados(todos);
  salvarAtual();
});

document.getElementById("btn-nova").addEventListener("click", () => {
  if (confirm("Deseja realmente iniciar uma nova planilha?")) {
    limparTabela();
    salvarAtual();
  }
});

document.getElementById("btn-salvar").addEventListener("click", salvarNoHistorico);
document.getElementById("btn-historico").addEventListener("click", listarHistorico);

window.addEventListener("beforeunload", () => salvarAtual());
