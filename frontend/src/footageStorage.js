const DATABASE_NAME = 'pitchvision-footage';
const DATABASE_VERSION = 1;
const CLIP_STORE = 'clips';
const THUMBNAIL_VERSION = 2;

let databasePromise;

function openDatabase() {
  if (!window.indexedDB) {
    return Promise.reject(new Error('This browser does not support local footage storage.'));
  }

  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(CLIP_STORE)) {
          const store = database.createObjectStore(CLIP_STORE, { keyPath: 'id' });
          store.createIndex('matchId', 'matchId', { unique: false });
        }
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => database.close();
        resolve(database);
      };
      request.onerror = () => {
        databasePromise = null;
        reject(request.error ?? new Error('The local footage database could not be opened.'));
      };
      request.onblocked = () => {
        databasePromise = null;
        reject(new Error('Close other PitchVision tabs before using local footage storage.'));
      };
    });
  }

  return databasePromise;
}

function runTransaction(mode, operation) {
  return openDatabase().then((database) => new Promise((resolve, reject) => {
    const transaction = database.transaction(CLIP_STORE, mode);
    let result;
    let operationError;
    const fail = (error) => {
      operationError = error;
      transaction.abort();
    };

    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(operationError ?? transaction.error ?? new Error('The footage update failed.'));
    transaction.onabort = () => reject(operationError ?? transaction.error ?? new Error('The footage update was cancelled.'));

    try {
      operation(transaction.objectStore(CLIP_STORE), transaction, (value) => {
        result = value;
      }, fail);
    } catch (error) {
      fail(error);
    }
  }));
}

function createClipId() {
  return window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function getFootageClips(matchId) {
  return runTransaction('readonly', (store, transaction, setResult) => {
    const request = store.index('matchId').getAll(matchId);
    request.onsuccess = () => {
      setResult(request.result.sort((first, second) => first.position - second.position));
    };
  });
}

export function addFootageClip(matchId, file, thumbnail) {
  const clip = {
    id: createClipId(),
    matchId,
    name: file.name,
    file,
    thumbnail,
    thumbnailVersion: THUMBNAIL_VERSION,
    position: 0,
  };

  return runTransaction('readwrite', (store, transaction, setResult) => {
    const request = store.index('matchId').getAll(matchId);
    request.onsuccess = () => {
      clip.position = request.result.length;
      store.add(clip);
      setResult(clip);
    };
  });
}

export function renameFootageClip(matchId, clipId, name) {
  return runTransaction('readwrite', (store, transaction, setResult, fail) => {
    const request = store.get(clipId);
    request.onsuccess = () => {
      if (!request.result || request.result.matchId !== matchId) {
        fail(new Error('That footage clip could not be found.'));
        return;
      }
      const clip = { ...request.result, name };
      store.put(clip);
      setResult(clip);
    };
  });
}

export function deleteFootageClip(matchId, clipId) {
  return runTransaction('readwrite', (store, transaction, setResult, fail) => {
    const request = store.index('matchId').getAll(matchId);
    request.onsuccess = () => {
      const orderedClips = request.result.sort((first, second) => first.position - second.position);
      const clipIndex = orderedClips.findIndex((clip) => clip.id === clipId);
      if (clipIndex < 0) {
        fail(new Error('That footage clip could not be found.'));
        return;
      }
      store.delete(clipId);
      orderedClips
        .filter((clip) => clip.id !== clipId)
        .forEach((clip, position) => store.put({ ...clip, position }));
      setResult(true);
    };
  });
}

export function deleteFootageForMatch(matchId) {
  if (!window.indexedDB) return Promise.resolve();
  return runTransaction('readwrite', (store, transaction, setResult) => {
    const request = store.index('matchId').getAll(matchId);
    request.onsuccess = () => {
      request.result.forEach((clip) => store.delete(clip.id));
      setResult(true);
    };
  });
}

export function reorderFootageClips(matchId, clipIds) {
  return runTransaction('readwrite', (store, transaction, setResult, fail) => {
    const request = store.index('matchId').getAll(matchId);
    request.onsuccess = () => {
      const clipsById = new Map(request.result.map((clip) => [clip.id, clip]));
      if (clipIds.length !== clipsById.size
        || new Set(clipIds).size !== clipIds.length
        || clipIds.some((id) => !clipsById.has(id))) {
        fail(new Error('The footage order changed. Refresh the page and try again.'));
        return;
      }
      clipIds.forEach((id, position) => store.put({ ...clipsById.get(id), position }));
      setResult(true);
    };
  });
}

export async function refreshFootageThumbnail(matchId, clip) {
  if (clip.thumbnailVersion === THUMBNAIL_VERSION) return clip;

  const thumbnail = await createFootageThumbnail(clip.file);
  return runTransaction('readwrite', (store, transaction, setResult, fail) => {
    const request = store.get(clip.id);
    request.onsuccess = () => {
      if (!request.result || request.result.matchId !== matchId) {
        fail(new Error('That footage clip could not be found.'));
        return;
      }
      const updatedClip = {
        ...request.result,
        thumbnail,
        thumbnailVersion: THUMBNAIL_VERSION,
      };
      store.put(updatedClip);
      setResult(updatedClip);
    };
  });
}

export function createFootageThumbnail(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    let isFinished = false;
    let isWaitingForPreviewSeek = false;
    let timeoutId;

    const finish = (thumbnail) => {
      if (isFinished) return;
      isFinished = true;
      clearTimeout(timeoutId);
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      video.load();
      resolve(thumbnail);
    };

    video.muted = true;
    video.preload = 'auto';
    video.playsInline = true;
    const captureFrame = () => {
      requestAnimationFrame(() => {
        try {
          if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
          if (!video.videoWidth || !video.videoHeight) {
            finish(null);
            return;
          }
          const scale = Math.min(1, 480 / video.videoWidth, 270 / video.videoHeight);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(video.videoWidth * scale);
          canvas.height = Math.round(video.videoHeight * scale);
          const context = canvas.getContext('2d');
          if (!context) {
            finish(null);
            return;
          }
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          finish(canvas.toDataURL('image/jpeg', 0.78));
        } catch (error) {
          finish(null);
        }
      });
    };
    video.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        const previewTime = Math.min(0.1, video.duration / 2);
        if (previewTime > 0) {
          isWaitingForPreviewSeek = true;
          video.currentTime = previewTime;
        }
      }
    }, { once: true });
    video.addEventListener('seeked', () => {
      isWaitingForPreviewSeek = false;
      captureFrame();
    }, { once: true });
    const handleFrameDataAvailable = () => {
      if (!isWaitingForPreviewSeek) captureFrame();
    };
    video.addEventListener('loadeddata', handleFrameDataAvailable);
    video.addEventListener('canplay', handleFrameDataAvailable);
    video.addEventListener('error', () => finish(null), { once: true });
    timeoutId = setTimeout(() => finish(null), 8000);
    video.src = url;
    video.load();
  });
}
