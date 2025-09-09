const wsUrl = location.origin.replace(/^http/, 'ws');
let ws, pc, channel;
let isSender = false;
let file = null, fileReader = null, chunkSize = 64 * 1024;
let fileBuffer = [], receivedSize = 0, fileSize = 0, fileName = '';

// Elements
const fileInput = document.getElementById('fileInput');
const generateBtn = document.getElementById('generateBtn');
const link = document.getElementById('link');
const copyBtn = document.getElementById('copyBtn');
const senderProgress = document.getElementById('senderProgress');
const senderStatus = document.getElementById('senderStatus');
const codeInput = document.getElementById('codeInput');
const connectBtn = document.getElementById('connectBtn');
const receiverProgress = document.getElementById('receiverProgress');
const receiverStatus = document.getElementById('receiverStatus');
const downloadLink = document.getElementById('downloadLink');

generateBtn.onclick = async () => {
  if (!fileInput.files.length) return alert('Select a file!');
  file = fileInput.files[0];
  isSender = true;
  setupWebSocket();
  generateBtn.disabled = true;
  senderStatus.textContent = "Generating link...";
};

copyBtn.onclick = () => {
  link.select();
  document.execCommand('copy');
};

connectBtn.onclick = async () => {
  const room = parseRoom(codeInput.value);
  if (!room) return alert('Invalid code/link');
  isSender = false;
  setupWebSocket(room);
  connectBtn.disabled = true;
  receiverStatus.textContent = "Connecting...";
};

// Helpers

function parseRoom(input) {
  if (!input) return null;
  if (/^[a-zA-Z0-9\-]{6,12}$/.test(input)) return input;
  try {
    const u = new URL(input);
    const room = new URLSearchParams(u.search).get('room');
    return room && /^[a-zA-Z0-9\-]{6,12}$/.test(room) ? room : null;
  } catch {
    return null;
  }
}

function setupWebSocket(givenRoom) {
  ws = new WebSocket(wsUrl.replace(/^http/, 'ws'));
  const room = givenRoom || Math.random().toString(36).slice(2, 10);

  ws.onopen = () => {
    ws.send(JSON.stringify({ type: 'join', room }));
    if (isSender) {
      link.value = window.location.href.split('?')[0] + '?room=' + room;
      senderStatus.textContent = "Link generated. Share with receiver!";
    } else {
      receiverStatus.textContent = "Joined room. Awaiting connection...";
    }
  };

  ws.onmessage = async (event) => {
    const msg = JSON.parse(event.data);

    if (msg.type === 'joined') {
      if (!isSender) receiverStatus.textContent = "Room joined. Waiting for sender...";
    } else if (msg.type === 'full') {
      alert('Room full. Try another code!');
      location.reload();
    } else if (msg.type === 'ready') {
      if (isSender) await senderNegotiation(room);
      else await receiverNegotiation(room);
    } else if (msg.type === 'signal') {
      if (!pc) createPeer();
      handleSignal(msg.data);
    }
  };
}

function sendSignal(data) {
  ws && ws.send(JSON.stringify({ type: 'signal', data }));
}

function createPeer() {
  const config = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };
  pc = new RTCPeerConnection(config);

  pc.onicecandidate = e => {
    if (e.candidate) sendSignal({ candidate: e.candidate });
  };

  if (isSender) {
    channel = pc.createDataChannel('file');

    // IMPORTANT: set onopen to start sending file only when DataChannel is open
    channel.onopen = () => {
      console.log('DataChannel open, starting file send');
      sendFile();
    };

    channel.onclose = () => senderStatus.textContent = "Transfer done!";
    channel.onerror = e => console.error('Channel error:', e);
  } else {
    pc.ondatachannel = e => {
      channel = e.channel;
      channel.onmessage = receiveFile;

      receiverProgress.style.display = "block";
      receiverProgress.firstElementChild.style.width = '0%';
      receiverStatus.textContent = "Receiving...";

      channel.onclose = () => receiverStatus.textContent = "Transfer done!";
      channel.onerror = e => console.error('Channel error:', e);
    };
  }
}

async function senderNegotiation(room) {
  createPeer();
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  sendSignal({ sdp: offer });
}

async function receiverNegotiation(room) {
  createPeer();
}

async function handleSignal(data) {
  if (data.sdp) {
    await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
    if (data.sdp.type === 'offer') {
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendSignal({ sdp: answer });
    }
  }
  if (data.candidate) {
    await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
  }
}

function sendFile() {
  if (!channel || channel.readyState !== 'open' || !file) {
    console.warn('DataChannel not ready or no file');
    return;
  }

  // Send metadata first
  channel.send(JSON.stringify({ fileName: file.name, fileSize: file.size }));

  let offset = 0;
  const bar = senderProgress.firstElementChild;

  senderProgress.style.display = "block";
  senderStatus.textContent = "Sending... 0%";
  bar.style.width = '0%';

  const reader = new FileReader();

  reader.onload = e => {
    channel.send(e.target.result);
    offset += e.target.result.byteLength;

    const percent = Math.floor((offset / file.size) * 100);
    bar.style.width = percent + '%';
    senderStatus.textContent = `Sending... ${percent}%`;

    if (offset < file.size) {
      readSlice(offset);
    } else {
      senderStatus.textContent = "File sent!";
      generateBtn.disabled = false;
    }
  };

  reader.onerror = error => console.error('FileReader error:', error);

  function readSlice(o) {
    const slice = file.slice(o, o + chunkSize);
    reader.readAsArrayBuffer(slice);
  }

  readSlice(0);
}

function receiveFile(e) {
  if (typeof e.data === "string") {
    try {
      const meta = JSON.parse(e.data);
      fileName = meta.fileName;
      fileSize = meta.fileSize;
      fileBuffer = [];
      receivedSize = 0;

      receiverProgress.style.display = "block";
      receiverProgress.firstElementChild.style.width = '0%';
      receiverStatus.textContent = `Receiving... 0% (${fileName})`;
    } catch {
      console.warn('Invalid file metadata received');
    }
  } else {
    fileBuffer.push(e.data);
    receivedSize += e.data.byteLength;
    const percent = Math.floor((receivedSize / fileSize) * 100);

    receiverProgress.firstElementChild.style.width = percent + '%';
    receiverStatus.textContent = `Receiving... ${percent}% (${fileName})`;

    if (receivedSize >= fileSize) {
      const blob = new Blob(fileBuffer);
      downloadLink.href = URL.createObjectURL(blob);
      downloadLink.download = fileName;
      downloadLink.classList.remove('hidden');
      receiverStatus.textContent = `Received: ${fileName}`;
    }
  }
}
