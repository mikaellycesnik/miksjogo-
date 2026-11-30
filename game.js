const container = document.getElementById("tela3D");
const textoDistancia = document.getElementById("distancia");
const telaGameOver = document.getElementById("telaGameOver");

// 1. Configurar a Cena, Câmera e Renderizador 3D
const cena = new THREE.Scene();
cena.background = new THREE.Color(0x81d4fa); // Céu azul
cena.fog = new THREE.Fog(0x81d4fa, 20, 95);  // Neblina suave no horizonte

const camera = new THREE.PerspectiveCamera(50, 800 / 400, 0.1, 200);
const renderizador = new THREE.WebGLRenderer({ antialias: true });
renderizador.setSize(800, 400);
renderizador.shadowMap.enabled = true; // Ativa sombras reais!
container.appendChild(renderizador.domElement);

// 2. Iluminação (Sol + Luz ambiente)
const luzAmbiente = new THREE.AmbientLight(0xffffff, 0.6);
cena.add(luzAmbiente);

const luzSol = new THREE.DirectionalLight(0xffffff, 0.8);
luzSol.position.set(15, 30, 20);
luzSol.castShadow = true;
cena.add(luzSol);

// 3. Variáveis de Física do Jogo
let jogoAcabou = false;
let distancia = 0;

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

// 4. Criar a Estrada 3D Variada
const tiposDeTerreno = [
    { tipo: "reta", largura: 14, altura: 0 },
    { tipo: "quebraMolas", largura: 3.5, altura: 0.85 },
    { tipo: "reta", largura: 8, altura: 0 },
    { tipo: "morroGrande", largura: 18, altura: 3.6 },
    { tipo: "buraco", largura: 6.5, altura: -1.7 },
    { tipo: "reta", largura: 10, altura: 0 },
    { tipo: "morroPequeno", largura: 12, altura: 1.7 },
    { tipo: "quebraMolas", largura: 3.2, altura: 0.8 },
    { tipo: "buraco", largura: 5.5, altura: -1.5 }
];

let estrada = [];
function gerarEstrada() {
    estrada = [];
    let xAtual = -20;
    estrada.push({ xInicio: -20, xFim: 20, tipo: "reta", altura: 0 });
    xAtual = 20;

    for (let i = 0; i < 60; i++) {
        let trecho = tiposDeTerreno[i % tiposDeTerreno.length];
        estrada.push({
            xInicio: xAtual,
            xFim: xAtual + trecho.largura,
            tipo: trecho.tipo,
            altura: trecho.altura
        });
        xAtual += trecho.largura;
    }
}
gerarEstrada();

function alturaDoChao(posX) {
    for (let trecho of estrada) {
        if (posX >= trecho.xInicio && posX <= trecho.xFim) {
            if (trecho.tipo === "reta") return 0;
            let progresso = (posX - trecho.xInicio) / (trecho.xFim - trecho.xInicio);
            let curva = Math.sin(progresso * Math.PI);
            return trecho.altura * curva;
        }
    }
    return 0;
}

// Constrói a malha 3D do chão com relevo
const segmentosChao = 1200;
const larguraTotalChao = 900;
const geometriaChao = new THREE.PlaneGeometry(larguraTotalChao, 18, segmentosChao, 1);
geometriaChao.rotateX(-Math.PI / 2);

const posicoesVertices = geometriaChao.attributes.position;
for (let i = 0; i < posicoesVertices.count; i++) {
    let vx = posicoesVertices.getX(i) + (larguraTotalChao / 2) - 20;
    posicoesVertices.setX(i, vx);
    posicoesVertices.setY(i, alturaDoChao(vx));
}
geometriaChao.computeVertexNormals();

const materialChao = new THREE.MeshStandardMaterial({ color: 0x4caf50, flatShading: true });
const malhaChao = new THREE.Mesh(geometriaChao, materialChao);
malhaChao.receiveShadow = true;
cena.add(malhaChao);

// 5. Árvores 3D no fundo e na frente da pista
function criarArvore3D(x, z, escala) {
    const grupoArvore = new THREE.Group();

    const tronco = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.35, 2, 8),
        new THREE.MeshStandardMaterial({ color: 0x6d4c41 })
    );
    tronco.position.y = 1;
    tronco.castShadow = true;
    grupoArvore.add(tronco);

    const copa = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.4),
        new THREE.MeshStandardMaterial({ color: 0x2e7d32, flatShading: true })
    );
    copa.position.y = 2.8;
    copa.castShadow = true;
    grupoArvore.add(copa);

    grupoArvore.position.set(x, alturaDoChao(x), z);
    grupoArvore.scale.set(escala, escala, escala);
    cena.add(grupoArvore);
}

for (let i = 0; i < 90; i++) {
    let ax = i * 9 + Math.random() * 5;
    let az = -4.5 - Math.random() * 4; // Árvores atrás da pista
    criarArvore3D(ax, az, 0.8 + Math.random() * 0.7);
}

// 6. Construir o Carro 3D com Caçamba Fechada nas 4 Bordas
const grupoCarro = new THREE.Group();
cena.add(grupoCarro);

const matCarro = new THREE.MeshStandardMaterial({ color: 0xe53935 });
const matBorda = new THREE.MeshStandardMaterial({ color: 0xb71c1c });
const matRoda = new THREE.MeshStandardMaterial({ color: 0x212121 });

// Base do carro
const corpo = new THREE.Mesh(new THREE.BoxGeometry(carroDados.largura, carroDados.altura, carroDados.profundidade), matCarro);
corpo.castShadow = true;
grupoCarro.add(corpo);

// 4 Bordas da caçamba (esquerda, direita, fundo e frente)
const alturaBorda3D = 0.55;
const bordaEsq = new THREE.Mesh(new THREE.BoxGeometry(0.35, alturaBorda3D, carroDados.profundidade), matBorda);
bordaEsq.position.set(-carroDados.largura / 2 + 0.175, carroDados.altura / 2 + alturaBorda3D / 2, 0);
grupoCarro.add(bordaEsq);

const bordaDir = new THREE.Mesh(new THREE.BoxGeometry(0.35, alturaBorda3D, carroDados.profundidade), matBorda);
bordaDir.position.set(carroDados.largura / 2 - 0.175, carroDados.altura / 2 + alturaBorda3D / 2, 0);
grupoCarro.add(bordaDir);

const bordaFundo = new THREE.Mesh(new THREE.BoxGeometry(carroDados.largura, alturaBorda3D, 0.25), matBorda);
bordaFundo.position.set(0, carroDados.altura / 2 + alturaBorda3D / 2, -carroDados.profundidade / 2 + 0.125);
grupoCarro.add(bordaFundo);

const bordaFrente = new THREE.Mesh(new THREE.BoxGeometry(carroDados.largura, alturaBorda3D, 0.25), matBorda);
bordaFrente.position.set(0, carroDados.altura / 2 + alturaBorda3D / 2, carroDados.profundidade / 2 - 0.125);
grupoCarro.add(bordaFrente);

// 4 Rodas 3D
const geoRoda = new THREE.CylinderGeometry(0.55, 0.55, 0.4, 16);
geoRoda.rotateX(Math.PI / 2);
const posRodas = [
    [-1.4, -0.6, 1.2], [1.4, -0.6, 1.2],
    [-1.4, -0.6, -1.2], [1.4, -0.6, -1.2]
];
posRodas.forEach(p => {
    const roda = new THREE.Mesh(geoRoda, matRoda);
    roda.position.set(p[0], p[1], p[2]);
    roda.castShadow = true;
    grupoCarro.add(roda);
});

// 7. Construir o Ovo 3D com Rostinho
const grupoOvo = new THREE.Group();
cena.add(grupoOvo);

const geoOvo = new THREE.SphereGeometry(ovoDados.raio, 20, 20);
geoOvo.scale(0.85, 1.15, 0.85); // Formato oval
const matOvo = new THREE.MeshStandardMaterial({ color: 0xfff9c4 });
const malhaOvo = new THREE.Mesh(geoOvo, matOvo);
malhaOvo.castShadow = true;
grupoOvo.add(malhaOvo);

// Olhinhos 3D voltados para a câmera
const matOlho = new THREE.MeshBasicMaterial({ color: 0x212121 });
const olhoEsq = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), matOlho);
olhoEsq.position.set(-0.16, 0.1, 0.52);
grupoOvo.add(olhoEsq);

const olhoDir = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), matOlho);
olhoDir.position.set(0.16, 0.1, 0.52);
grupoOvo.add(olhoDir);

// 8. Loop de Física e Atualização
function atualizar() {
    if (jogoAcabou) return;

    if (teclas["ArrowRight"]) carroDados.velocidade += 0.014;
    else if (teclas["ArrowLeft"]) carroDados.velocidade -= 0.014;
    else carroDados.velocidade *= 0.95;

    if (carroDados.velocidade > 0.36) carroDados.velocidade = 0.36;
    if (carroDados.velocidade < -0.2) carroDados.velocidade = -0.2;

    carroDados.x += carroDados.velocidade;
    if (carroDados.x < 0) carroDados.x = 0;

    distancia = carroDados.x * 2.5;
    textoDistancia.innerText = Math.floor(distancia);

    // Inclinação do carro nas rampas
    let rodaTrasX = carroDados.x - 1.4;
    let rodaFrenteX = carroDados.x + 1.4;
    let rodaTrasY = alturaDoChao(rodaTrasX);
    let rodaFrenteY = alturaDoChao(rodaFrenteX);

    carroDados.y = (rodaTrasY + rodaFrenteY) / 2 + 1.15;
    let anguloAnterior = carroDados.angulo;
    carroDados.angulo = Math.atan2(rodaFrenteY - rodaTrasY, rodaFrenteX - rodaTrasX);

    grupoCarro.position.set(carroDados.x, carroDados.y, 0);
    grupoCarro.rotation.z = carroDados.angulo;

    // Sacudida nos quebra-molas faz o ovo pular
    let sacudida = Math.abs(carroDados.angulo - anguloAnterior);
    if (sacudida > 0.045 && ovoDados.alturaDoTeto === 0 && Math.abs(carroDados.velocidade) > 0.16) {
        ovoDados.velocidadePulo = sacudida * 2.2;
    }

    // Física do Ovo dentro da caçamba
    if (!ovoDados.caiuFora) {
        let forcaDaRampa = -Math.sin(carroDados.angulo) * 0.018;
        ovoDados.velocidadeX += forcaDaRampa - (carroDados.velocidade * 0.032);
        ovoDados.velocidadeX *= 0.93;
        ovoDados.posNoCarro += ovoDados.velocidadeX;

        if (ovoDados.alturaDoTeto > 0 || ovoDados.velocidadePulo > 0) {
            ovoDados.alturaDoTeto += ovoDados.velocidadePulo;
            ovoDados.velocidadePulo -= 0.018;
            if (ovoDados.alturaDoTeto <= 0) {
                ovoDados.alturaDoTeto = 0;
                ovoDados.velocidadePulo = 0;
            }
        }

        let limiteBorda = (carroDados.largura / 2) - 0.35 - (ovoDados.raio * 0.85);

        // Borda direita
        if (ovoDados.posNoCarro > limiteBorda) {
            if (ovoDados.alturaDoTeto > alturaBorda3D) {
                if (ovoDados.posNoCarro > carroDados.largura / 2) ovoDados.caiuFora = true;
            } else {
                ovoDados.posNoCarro = limiteBorda;
                if (Math.abs(ovoDados.velocidadeX) > 0.11) ovoDados.velocidadePulo = Math.abs(ovoDados.velocidadeX) * 1.3;
                ovoDados.velocidadeX *= -0.45;
            }
        }

        // Borda esquerda
        if (ovoDados.posNoCarro < -limiteBorda) {
            if (ovoDados.alturaDoTeto > alturaBorda3D) {
                if (ovoDados.posNoCarro < -carroDados.largura / 2) ovoDados.caiuFora = true;
            } else {
                ovoDados.posNoCarro = -limiteBorda;
                if (Math.abs(ovoDados.velocidadeX) > 0.11) ovoDados.velocidadePulo = Math.abs(ovoDados.velocidadeX) * 1.3;
                ovoDados.velocidadeX *= -0.45;
            }
        }

        let distY = (carroDados.altura / 2) + (ovoDados.raio * 1.15) + ovoDados.alturaDoTeto;
        ovoDados.xGlobal = carroDados.x + (ovoDados.posNoCarro * Math.cos(carroDados.angulo)) - (distY * Math.sin(carroDados.angulo));
        ovoDados.yGlobal = carroDados.y + (ovoDados.posNoCarro * Math.sin(carroDados.angulo)) + (distY * Math.cos(carroDados.angulo));

        grupoOvo.position.set(ovoDados.xGlobal, ovoDados.yGlobal, 0);
        grupoOvo.rotation.z = carroDados.angulo;
    } else {
        ovoDados.xGlobal += ovoDados.velocidadeX;
        ovoDados.velocidadePulo -= 0.02;
        ovoDados.yGlobal += ovoDados.velocidadePulo;
        grupoOvo.position.set(ovoDados.xGlobal, ovoDados.yGlobal, 0);
        grupoOvo.rotation.z -= 0.08;

        if (ovoDados.yGlobal - ovoDados.raio <= alturaDoChao(ovoDados.xGlobal)) {
            jogoAcabou = true;
            telaGameOver.style.display = "flex";
        }
    }

    // Câmera acompanha o carro com um ângulo 3D suave
    camera.position.set(carroDados.x + 2, carroDados.y + 4.5, 13.5);
    camera.lookAt(carroDados.x + 2, carroDados.y + 1, 0);
}

function animar() {
    atualizar();
    renderizador.render(cena, camera);
    requestAnimationFrame(animar);
}

function reiniciarJogo() {
    jogoAcabou = false;
    telaGameOver.style.display = "none";
    carroDados.x = 0;
    carroDados.velocidade = 0;
    carroDados.angulo = 0;
    ovoDados.posNoCarro = 0;
    ovoDados.alturaDoTeto = 0;
    ovoDados.velocidadeX = 0;
    ovoDados.velocidadePulo = 0;
    ovoDados.caiuFora = false;
}

animar();