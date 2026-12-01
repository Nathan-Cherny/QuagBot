const STORE = 'pdfs';

function openCache() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('quagbot-pdf-previews', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withCache(mode, operation) {
  const db = await openCache();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = operation(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export function readPreview(accountId, documentId) {
  return withCache('readonly', (store) => store.get([accountId, documentId]));
}

export function savePreview(accountId, documentId, file) {
  const pdf = file.slice(0, file.size, 'application/pdf');
  return withCache('readwrite', (store) => store.put(pdf, [accountId, documentId]));
}
