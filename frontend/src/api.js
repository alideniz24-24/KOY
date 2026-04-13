const BASE = import.meta.env.VITE_API_URL || '/api';

export async function getPersons() {
  const r = await fetch(`${BASE}/persons`);
  return r.json();
}

export async function getPerson(id) {
  const r = await fetch(`${BASE}/persons/${id}`);
  return r.json();
}

export async function createPerson(data) {
  const r = await fetch(`${BASE}/persons`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return r.json();
}

export async function updatePerson(id, data) {
  const r = await fetch(`${BASE}/persons/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return r.json();
}

export async function deletePerson(id) {
  const r = await fetch(`${BASE}/persons/${id}`, { method: 'DELETE' });
  return r.json();
}

export async function getRelationships() {
  const r = await fetch(`${BASE}/relationships`);
  return r.json();
}

export async function createRelationship(person1_id, person2_id, type) {
  const r = await fetch(`${BASE}/relationships`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ person1_id, person2_id, type })
  });
  return r.json();
}

export async function deleteRelationship(id) {
  const r = await fetch(`${BASE}/relationships/${id}`, { method: 'DELETE' });
  return r.json();
}

export async function getKinship(fromId, toId) {
  const r = await fetch(`${BASE}/kinship/${fromId}/${toId}`);
  return r.json();
}

export async function getAllRelatives(fromId) {
  const r = await fetch(`${BASE}/kinship/all/${fromId}`);
  return r.json();
}
