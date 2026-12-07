# Ultrassom Laranjeiras: Agenda de Exames

Aplicativo Android para agendamento e controle de exames de ultrassonografia da clínica Ultrassom Laranjeiras.
Funciona totalmente offline: os dados ficam armazenados no próprio aparelho, sem servidor e sem acesso à internet.

O front-end foi construído em React e é o mesmo da versão web, que consome a API [patient-exam](https://github.com/thalison/patient-exam) (Node.js + Express + MySQL). No app, a camada de API foi substituída por armazenamento local, mantendo as mesmas regras de negócio.

## Funcionalidades

### Agenda
- Cadastro, edição e exclusão de exames
- Autocompletar do paciente: ao digitar o nome, o app sugere pacientes já atendidos (busca sem acento e pelo começo de cada palavra); escolher um preenche nome e telefone
- Lista agrupada por dia, com filtros (Próximos, Hoje, Anteriores, Todos) e busca por paciente, exame ou telefone
- Horários de 30 em 30 minutos, com os horários já ocupados bloqueados na data escolhida
- Impede dois exames na mesma data e horário
- Data no formato dd/mm/aaaa, com máscara e seletor de calendário
- Máscara de telefone e atalho para ligar para o paciente

### Lembrete pelo WhatsApp
- Botão em cada exame (de hoje em diante) que abre a conversa com o paciente, com a mensagem de confirmação pronta: nome, exame, dia ("hoje", "amanhã", "na terça-feira (08/12)") e horário
- Registro de lembrete enviado, com a hora do envio; o registro é apagado se a data ou o horário do exame mudar
- O texto da mensagem fica em `web/src/utils/whatsapp.js`

### Exames realizados
- Marcação do exame como realizado, informando valor e forma de pagamento (Dinheiro ou Pix)
- Aba própria com busca, filtros por período (Hoje, 7 dias, Este mês, Todos) e por forma de pagamento
- Totais recebidos, separados por Dinheiro e Pix, de acordo com os filtros aplicados
- Opção de desfazer, devolvendo o exame para a agenda

### Outros
- Tela de abertura com a logo da clínica
- Layout responsivo, pensado para uso no celular

## Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Interface | React 19, JavaScript, CSS |
| Build do front-end | Vite + vite-plugin-singlefile (gera um único `index.html`) |
| Armazenamento | `localStorage` do WebView |
| App Android | Java (Activity com WebView) |
| Empacotamento | aapt, dx, zipalign e apksigner (sem Gradle) |

## Estrutura do projeto

```text
ultrassom-app/
├── web/                          # front-end React
│   ├── src/
│   │   ├── components/
│   │   │   ├── ExamForm.jsx           # cadastro e edição de exames
│   │   │   ├── ExamList.jsx           # agenda agrupada por dia
│   │   │   ├── CompleteExamModal.jsx  # janela "marcar como realizado"
│   │   │   ├── PerformedList.jsx      # aba de exames realizados
│   │   │   ├── Splash.jsx             # tela de abertura
│   │   │   └── Toast.jsx              # mensagens de sucesso e erro
│   │   ├── services/api.js       # armazenamento local com as regras da API
│   │   ├── utils/format.js       # datas, horários, telefone e valores
│   │   ├── utils/whatsapp.js     # mensagem e link do lembrete pelo WhatsApp
│   │   ├── utils/patients.js     # lista de pacientes e busca do autocompletar
│   │   ├── assets/logo.png
│   │   ├── App.jsx
│   │   └── styles.css
│   ├── index.html
│   └── vite.config.js
├── android/
│   ├── AndroidManifest.xml
│   ├── src/br/com/ultrassomlaranjeiras/agenda/MainActivity.java
│   ├── res/                      # ícone e nome do app
│   └── release.keystore          # chave de assinatura
└── build-apk.sh                  # script de geração do APK
```

## Como funciona

O `services/api.js` expõe as mesmas funções da versão web (`listExams`, `getExam`, `createExam`, `updateExam`, `deleteExam`, além de `completeExam` e `reopenExam`), com as mesmas validações e mensagens do back-end. Por isso os componentes React funcionam nas duas versões sem alteração.

Cada exame tem um `status` (`agendado` ou `realizado`). Os valores são guardados em centavos (`price_cents`) para evitar erros de arredondamento com números decimais.

O Vite gera um único `index.html` com JavaScript, CSS e imagens embutidos. O `MainActivity.java` abre esse arquivo em um WebView, converte os diálogos de confirmação do JavaScript em diálogos nativos do Android e encaminha os links externos para os apps do celular: telefone para o discador e `wa.me` para o WhatsApp.

## Executando em desenvolvimento

```bash
cd web
npm install
npm run dev
```

Acesse `http://localhost:5173`.

## Gerando o APK

Requer Linux (ou WSL no Windows):

```bash
sudo apt install android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange openjdk-21-jdk nodejs npm
VERSION_CODE=7 VERSION_NAME=1.5 ./build-apk.sh
```

O arquivo `ultrassom-laranjeiras.apk` é gerado na raiz do projeto.

- Aumente o `VERSION_CODE` a cada nova versão.
- Atualize `APP_VERSION` em `web/src/components/Splash.jsx`, que é a versão exibida na abertura.
- O script pede a senha da chave de assinatura (ou use a variável `KS_PASS`). A chave e a senha não ficam no repositório.
- Use sempre o mesmo `android/release.keystore`. Só APKs assinados com a mesma chave podem ser instalados por cima da versão anterior sem apagar os dados.

## Instalação no celular

1. Copie o APK para o aparelho e abra o arquivo.
2. Permita a instalação de apps desta fonte quando o Android solicitar.
3. Se o Play Protect exibir um aviso, toque em **Mais detalhes → Instalar mesmo assim**.

Requer Android 7.0 ou superior.

## Dados e privacidade

- O app não solicita nenhuma permissão, nem acesso à internet. Os dados dos pacientes não saem do aparelho.
- Os dados existem apenas no celular onde o app está instalado. Desinstalar o app ou limpar seus dados apaga todos os registros.
- Por se tratar de dados de saúde, protegidos pela LGPD, recomenda-se manter o celular com bloqueio de tela.

## Histórico de versões

| Versão | Build | Alterações |
| --- | --- | --- |
| 1.0 | 1 | Agenda de exames offline |
| 1.1 | 2 | Tela de abertura |
| 1.1 | 3 | Logo em alta resolução |
| 1.2 | 4 | Exames realizados, com valor, forma de pagamento e totais |
| 1.3 | 5 | Lembrete de confirmação pelo WhatsApp |
| 1.4 | 6 | Autocompletar de pacientes no cadastro |

## Autor

Thalison Pelegrini
