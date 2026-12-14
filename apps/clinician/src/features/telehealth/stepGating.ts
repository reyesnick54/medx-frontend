/** Client-side safety gates for the telehealth after-visit flow (FE-24). */

export function canStartAmbientRecording(recordingConsentGranted: boolean): boolean {
  return recordingConsentGranted;
}

export function canSignAfterVisitSummary(noteSignedOff: boolean): boolean {
  return noteSignedOff;
}

export function canReleaseAfterVisitSummary(avsSignedOff: boolean, avsReleased: boolean): boolean {
  return avsSignedOff && !avsReleased;
}

export function canCompleteTelehealthVisit(noteSignedOff: boolean, visitCompleted: boolean): boolean {
  return noteSignedOff && !visitCompleted;
}