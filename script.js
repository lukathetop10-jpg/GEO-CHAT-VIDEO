// --- Language Switcher ---
const settingsBtn = document.getElementById('settingsBtn');
const settingsPopup = document.getElementById('settings-popup');
const langBtns = document.querySelectorAll('.lang-btn');

const translations = {
    ka: {
        'main-title': 'GEO ჩათი ვიდეო',
        'startBtn': 'დაწყება',
        'nextBtn': 'შემდეგი',
        'my-gender-label': 'ჩემი სქესი:',
        'target-gender-label': 'ვისთან გინდა ჩატი:',
        'my-gender-male': 'კაცი',
        'my-gender-female': 'ქალი',
        'my-gender-other': 'სხვა',
        'target-gender-any': 'არ აქვს მნიშვნელობა',
        'target-gender-male': 'კაცი',
        'target-gender-female': 'ქალი',
        'target-gender-other': 'სხვა',
        'chat-input': 'მიწერე რამე...',
        'chat-send': 'გაგზავნა',
        'settings-title': 'ენა',
    },
    en: {
        'main-title': 'GEO CHAT VIDEO',
        'startBtn': 'Start',
        'nextBtn': 'Next',
        'my-gender-label': 'My gender:',
        'target-gender-label': 'Looking for:',
        'my-gender-male': 'Male',
        'my-gender-female': 'Female',
        'my-gender-other': 'Other',
        'target-gender-any': 'Any',
        'target-gender-male': 'Male',
        'target-gender-female': 'Female',
        'target-gender-other': 'Other',
        'chat-input': 'Type a message...',
        'chat-send': 'Send',
        'settings-title': 'Language',
    }
};

function setLanguage(lang) {
    // Title
    const title = document.querySelector('.main-title');
    if (title) title.textContent = translations[lang]['main-title'];
    // Start/Next buttons
    const startBtn = document.getElementById('startBtn');
    const nextBtn = document.getElementById('nextBtn');
    if (startBtn) startBtn.textContent = translations[lang]['startBtn'];
    if (nextBtn) nextBtn.textContent = translations[lang]['nextBtn'];
    // Gender labels
    const myGenderLabel = document.querySelector('label[for="my-gender"]');
    const targetGenderLabel = document.querySelector('label[for="target-gender"]');
    if (myGenderLabel) myGenderLabel.textContent = translations[lang]['my-gender-label'];
    if (targetGenderLabel) targetGenderLabel.textContent = translations[lang]['target-gender-label'];
    // Gender select options
    const myGender = document.getElementById('my-gender');
    if (myGender) {
        myGender.options[0].text = translations[lang]['my-gender-male'];
        myGender.options[1].text = translations[lang]['my-gender-female'];
        myGender.options[2].text = translations[lang]['my-gender-other'];
    }
    const targetGender = document.getElementById('target-gender');
    if (targetGender) {
        targetGender.options[0].text = translations[lang]['target-gender-any'];
        targetGender.options[1].text = translations[lang]['target-gender-male'];
        targetGender.options[2].text = translations[lang]['target-gender-female'];
        targetGender.options[3].text = translations[lang]['target-gender-other'];
    }
    // Chat input placeholder
    const chatInput = document.getElementById('chat-input');
    if (chatInput) chatInput.placeholder = translations[lang]['chat-input'];
    // Chat send button
    const chatSendBtn = document.querySelector('#chat-form button[type="submit"]');
    if (chatSendBtn) chatSendBtn.textContent = translations[lang]['chat-send'];
    // Settings popup title
    const settingsTitle = document.querySelector('#settings-popup .settings-title');
    if (settingsTitle) settingsTitle.textContent = translations[lang]['settings-title'] + ' / ენა';
        // Video labels
        const localLabel = document.getElementById('local-label');
        const remoteLabel = document.getElementById('remote-label');
        if (localLabel) localLabel.textContent = translations[lang]['local-label'] || 'თქვენი ვიდეო';
        if (remoteLabel) remoteLabel.textContent = translations[lang]['remote-label'] || 'მომხმარებლის ვიდეო';
}

let currentLang = 'ka';

if (settingsBtn && settingsPopup) {
    settingsBtn.onclick = (e) => {
        e.stopPropagation();
        settingsPopup.classList.toggle('show');
    };
    document.body.addEventListener('click', (e) => {
        if (!settingsPopup.contains(e.target) && e.target !== settingsBtn) {
            settingsPopup.classList.remove('show');
        }
    });
}

langBtns.forEach(btn => {
    btn.onclick = () => {
        const lang = btn.getAttribute('data-lang');
        setLanguage(lang);
        currentLang = lang;
        settingsPopup.classList.remove('show');
    };
});

// Default language
setLanguage(currentLang);
// --- Text Chat ---
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const chatMessages = document.getElementById('chat-messages');

function appendMessage(text, isMe = false) {
    const msgDiv = document.createElement('div');
    msgDiv.className = 'msg' + (isMe ? ' me' : '');
    msgDiv.textContent = text;
    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

if (chatForm) {
    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const msg = chatInput.value.trim();
        if (msg && socket && partnerId) {
            socket.emit('signal', { data: { chat: msg } });
            appendMessage(msg, true);
            chatInput.value = '';
        }
    });
}

// GEO CHAT VIDEO - signaling
const localVideo = document.getElementById('localVideo');
const remoteVideo = document.getElementById('remoteVideo');
const startBtn = document.getElementById('startBtn');
const nextBtn = document.getElementById('nextBtn');

let localStream;
let remoteStream;
let peerConnection;
let socket;
let partnerId = null;
const servers = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

function resetConnection() {
    if (peerConnection) peerConnection.close();
    peerConnection = null;
    remoteStream = null;
    remoteVideo.srcObject = null;
    partnerId = null;
}


startBtn.onclick = async () => {
    startBtn.disabled = true;
    nextBtn.disabled = false;
    try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localVideo.srcObject = localStream;

        // სქესის არჩევის მნიშვნელობები
        const myGender = document.getElementById('my-gender')?.value || 'other';
        const targetGender = document.getElementById('target-gender')?.value || 'any';

        // Socket.io კავშირი
        if (!socket) {
            socket = io('http://localhost:3000'); // შეცვალე საჭიროებისამებრ

            socket.on('partner', async ({ partnerId: pid }) => {
                partnerId = pid;
                await createPeerConnection(true);
            });

            socket.on('signal', async ({ from, data }) => {
                if (data.chat) {
                    appendMessage(data.chat, false);
                    return;
                }
                if (!peerConnection && (data.sdp || data.candidate)) await createPeerConnection(false);
                if (data.sdp) {
                    await peerConnection.setRemoteDescription(new RTCSessionDescription(data.sdp));
                    if (data.sdp.type === 'offer') {
                        const answer = await peerConnection.createAnswer();
                        await peerConnection.setLocalDescription(answer);
                        socket.emit('signal', { data: { sdp: peerConnection.localDescription } });
                    }
                } else if (data.candidate) {
                    try {
                        await peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate));
                    } catch (e) { console.error(e); }
                }
            });

            socket.on('partner-disconnected', () => {
                alert('მეორე მომხმარებელი გათიშულია');
                resetConnection();
            });
            // სქესის გაგზავნა სერვერზე
            socket.emit('set-gender', { myGender, targetGender });
        } else {
            socket.emit('next', { myGender, targetGender });
        }
    } catch (err) {
        alert('ვერ მოხერხდა კამერის ჩართვა: ' + err.message);
        startBtn.disabled = false;
    }
};

async function createPeerConnection(isInitiator) {
    peerConnection = new RTCPeerConnection(servers);
    remoteStream = new MediaStream();
    remoteVideo.srcObject = remoteStream;

    localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, localStream);
    });

    peerConnection.ontrack = (event) => {
        event.streams[0].getTracks().forEach(track => {
            remoteStream.addTrack(track);
        });
    };

    peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
            socket.emit('signal', { data: { candidate: event.candidate } });
        }
    };

    if (isInitiator) {
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        socket.emit('signal', { data: { sdp: peerConnection.localDescription } });
    }
}

nextBtn.onclick = () => {
    if (socket) {
        resetConnection();
        socket.emit('next');
    }
};
