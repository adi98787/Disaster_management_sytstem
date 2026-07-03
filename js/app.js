const BACKEND_URL = window.BACKEND_URL || 'http://localhost:5000';
const API = `${BACKEND_URL}/api`;
const SOCKET_URL = BACKEND_URL;
const token = localStorage.getItem('token');
const savedUser = JSON.parse(localStorage.getItem('user') || 'null');
let socket;
let map;
let myMarker;
let sosMarkers = [];
let volunteerMarkers = [];
let shelterMarkers = [];

const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');
if (menuBtn && navLinks) {
  menuBtn.addEventListener('click', () => navLinks.classList.toggle('show'));
}

function authHeaders() {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

function saveAuth(data) {
  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data.user));
}

function logout() {
  localStorage.clear();
  location.href = 'login.html';
}

async function registerUser(event) {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(event.target));
  const res = await fetch(`${API}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) return alert(data.message || 'Registration failed');
  saveAuth(data);
  location.href = 'dashboard.html';
}

async function loginUser(event) {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(event.target));
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) return alert(data.message || 'Login failed');
  saveAuth(data);
  location.href = 'dashboard.html';
}

function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Geolocation is not supported'));
    navigator.geolocation.getCurrentPosition(
      position => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      error => reject(error),
      { enableHighAccuracy: true, timeout: 12000 }
    );
  });
}

function initMap(lat = 25.5941, lng = 85.1376) {
  map = L.map('map').setView([lat, lng], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap'
  }).addTo(map);
}

async function initDashboard() {
  if (!token) {
    location.href = 'login.html';
    return;
  }

  document.getElementById('welcomeText').textContent = `Welcome, ${savedUser?.name || 'User'} 👋`;

  try {
    const loc = await getCurrentLocation();
    initMap(loc.lat, loc.lng);
    myMarker = L.marker([loc.lat, loc.lng]).addTo(map).bindPopup('Your current location').openPopup();
  } catch (error) {
    initMap();
    alert('Location permission denied. Default map location is shown.');
  }

  socket = io(SOCKET_URL);
  socket.emit('join-emergency-room', 'public-emergency');

  socket.on('new-sos', sos => {
    renderSosItem(sos, true);
    addSosMarker(sos);
  });

  socket.on('sos-updated', () => loadSosList());
  socket.on('volunteer-updated', () => loadVolunteers());

  socket.on('receive-message', data => {
    const box = document.getElementById('chatBox');
    const div = document.createElement('div');
    div.className = 'chat-msg';
    div.innerHTML = `<b>${escapeHtml(data.name)}</b> <span class="badge">${data.time}</span><br>${escapeHtml(data.message)}`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  });

  socket.on('location-updated', data => {
    if (!data.lat || !data.lng) return;
    L.marker([data.lat, data.lng]).addTo(map).bindPopup(`${data.name || 'User'} live location`);
  });

  await Promise.all([loadSosList(), loadVolunteers(), loadShelters()]);
}

async function sendSOS() {
  try {
    const loc = await getCurrentLocation();
    const body = {
      disasterType: document.getElementById('disasterType').value,
      message: document.getElementById('sosMessage').value,
      lat: loc.lat,
      lng: loc.lng
    };

    const res = await fetch(`${API}/sos`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) return alert(data.message || 'SOS failed');

    if (socket) socket.emit('live-location', { name: savedUser?.name, lat: loc.lat, lng: loc.lng });
    alert('SOS sent successfully! Volunteers can see your location.');
    loadSosList();
  } catch (error) {
    alert('Could not send SOS: ' + error.message);
  }
}

async function loadSosList() {
  const res = await fetch(`${API}/sos`, { headers: authHeaders() });
  const list = await res.json();
  document.getElementById('sosList').innerHTML = '';
  clearMarkers(sosMarkers);
  list.forEach(sos => {
    renderSosItem(sos);
    addSosMarker(sos);
  });
}

function renderSosItem(sos, prepend = false) {
  const list = document.getElementById('sosList');
  if (!list) return;
  const div = document.createElement('div');
  div.className = 'item danger';
  div.innerHTML = `
    <b>${escapeHtml(sos.disasterType)}</b> <span class="badge">${escapeHtml(sos.status)}</span><br>
    <small>${new Date(sos.createdAt).toLocaleString()}</small><br>
    <b>Name:</b> ${escapeHtml(sos.name)}<br>
    <b>Phone:</b> ${escapeHtml(sos.phone || 'N/A')}<br>
    <b>Message:</b> ${escapeHtml(sos.message || 'No message')}<br>
    <button class="btn btn-light" onclick="updateSosStatus('${sos._id}', 'assigned')">Mark Assigned</button>
    <button class="btn btn-success" onclick="updateSosStatus('${sos._id}', 'resolved')">Resolve</button>
  `;
  if (prepend) list.prepend(div); else list.appendChild(div);
}

function addSosMarker(sos) {
  if (!map || !sos.location) return;
  const marker = L.marker([sos.location.lat, sos.location.lng])
    .addTo(map)
    .bindPopup(`🚨 SOS: ${sos.disasterType}<br>${sos.name}<br>${sos.status}`);
  sosMarkers.push(marker);
}

async function updateSosStatus(id, status) {
  const res = await fetch(`${API}/sos/${id}/status`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ status })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.message || 'Status update failed');
  loadSosList();
}

async function registerVolunteer() {
  try {
    const loc = await getCurrentLocation();
    const skills = prompt('Enter your skills, example: first aid, rescue, driving') || '';
    const res = await fetch(`${API}/volunteers`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ skills, lat: loc.lat, lng: loc.lng, availability: true })
    });
    const data = await res.json();
    if (!res.ok) return alert(data.message || 'Volunteer registration failed');
    alert('Volunteer location updated successfully!');
    loadVolunteers();
  } catch (error) {
    alert('Could not register volunteer: ' + error.message);
  }
}

async function loadVolunteers() {
  const res = await fetch(`${API}/volunteers`, { headers: authHeaders() });
  const volunteers = await res.json();
  const list = document.getElementById('volunteerList');
  list.innerHTML = '';
  clearMarkers(volunteerMarkers);
  volunteers.forEach(v => {
    const div = document.createElement('div');
    div.className = 'item success';
    div.innerHTML = `<b>${escapeHtml(v.user?.name || 'Volunteer')}</b><br>Skills: ${escapeHtml(v.skills || 'N/A')}<br>Status: ${v.availability ? 'Available' : 'Unavailable'}`;
    list.appendChild(div);
    if (map && v.location) {
      const marker = L.marker([v.location.lat, v.location.lng]).addTo(map).bindPopup(`🙋 Volunteer: ${v.user?.name || 'Volunteer'}`);
      volunteerMarkers.push(marker);
    }
  });
}

async function loadShelters() {
  const res = await fetch(`${API}/shelters`, { headers: authHeaders() });
  const shelters = await res.json();
  const list = document.getElementById('shelterList');
  list.innerHTML = '';
  clearMarkers(shelterMarkers);
  shelters.forEach(s => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `<b>${escapeHtml(s.name)}</b><br>${escapeHtml(s.address)}<br>Capacity: ${s.capacity}<br>Contact: ${escapeHtml(s.contact || 'N/A')}`;
    list.appendChild(div);
    if (map && s.location) {
      const marker = L.marker([s.location.lat, s.location.lng]).addTo(map).bindPopup(`🏠 Shelter: ${s.name}<br>Capacity: ${s.capacity}`);
      shelterMarkers.push(marker);
    }
  });
}

async function seedShelters() {
  const res = await fetch(`${API}/shelters/seed`, { method: 'POST', headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) return alert(data.message || 'Could not add shelters');
  alert(data.message || 'Shelters added');
  loadShelters();
}

function sendChatMessage() {
  const input = document.getElementById('chatInput');
  const message = input.value.trim();
  if (!message) return;
  socket.emit('send-message', { room: 'public-emergency', name: savedUser?.name || 'User', message });
  input.value = '';
}

function clearMarkers(markers) {
  markers.forEach(marker => marker.remove());
  markers.length = 0;
}

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
