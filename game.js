const container = document.getElementById("tela3D");
const textoDistancia = document.getElementById("distancia");
const textoRecorde = document.getElementById("recorde");
const avisoGelo = document.getElementById("avisoGelo");
const textoTempoGelo = document.getElementById("tempoGelo");
const telaGameOver = document.getElementById("telaGameOver");

// 1. Configurar a Cena, Câmera e Renderizador 3D
const cena = new THREE.Scene();
cena.background = new THREE.Color(0x81d4fa);
cena.fog = new THREE.Fog(0x81d4fa, 20, 95);

const camera = new THREE.PerspectiveCamera(50, 800 / 400, 0.1, 200);
const renderizador = new THREE.WebGLRenderer({ antialias: true });
renderizador.setSize(800, 400);
renderizador.shadowMap.enabled = true;
container.appendChild(renderizador.domElement);

// 2. Iluminação
const luzAmbiente = new THREE.AmbientLight(0xffffff, 0.65);
cena.add(luzAmbiente);

const luzSol = new THREE.DirectionalLight(0xffffff, 0.8);
luzSol.position.set(15, 30, 20);
luzSol.castShadow = true;
cena.add(luzSol);

// 3. Variáveis de Física, Recorde e Poder de Gelo
let jogoAcabou = false;
let distancia = 0;

let recorde = Number(localStorage.getItem("recordeOvo3D")) || 0;
textoRecorde.innerText = recorde;

let tempoCongelado = 0;

let carroDados = {
    x: 0,
    y: 0,
    largura: 4.4,
    altura: 1.2,
    profundidade: 2.4,
    velocidade: 0,
    angulo: 0
};

let ovoDados = {
    posNoCarro: 0,
    alturaDoTeto: 0,
    raio: 0.65,
    velocidadeX: 0,
    velocidadePulo: 0,
    caiuFora: false,
    xGlobal: 0,
    yGlobal: 0
};

let teclas = {};
window.addEventListener("keydown", (e) => teclas[e.key] = true);
window.addEventListener("keyup", (e) => teclas[e.key] = false);

// 4. Criar a Estrada 3D com Obstáculos Aleatórios (sem repetir ordem!)
const tiposDeTerreno = [
    { tipo: "reta", largura: 12, altura: 0 },
    { tipo: "quebraMolas", largura: 3.5, altura: 0.85 },
    { tipo: "morroGrande", largura: 18, altura: 3.6 },
    { tipo: "buraco", largura: 6.5, altura: -1.7 },
    { tipo: "morroPequeno", largura: 12, altura: 1.8 },
    { tipo: "morroGigante", largura: 22, altura: 4.4 },
    { tipo: "buracoFundo", largura: 8, altura: -2.1 }
];

let estrada = [];
const segmentosChao = 1400;
const larguraTotalChao = 1000;
const geometriaChao = new THREE.PlaneGeometry(larguraTotalChao, 18, segmentosChao, 1);
geometriaChao.rotateX(-Math.PI / 2);

const materialChao = new THREE.MeshStandardMaterial({ color: 0x4caf50, flatShading: true });
const malhaChao = new THREE.Mesh(geometriaChao, materialChao);
malhaChao