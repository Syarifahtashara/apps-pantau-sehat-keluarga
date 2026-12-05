import { useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type { FamilyMember, HealthAdvice, HealthCheckup } from '../types/health';

export function useFamilyHealth() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [checkups, setCheckups] = useState<HealthCheckup[]>([]);
  const [adviceByMember, setAdviceByMember] = useState<Record<string, HealthAdvice>>({});
  const [loadingData, setLoadingData] = useState(false);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  // Track Firebase Google authentication state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (firebaseUser) {
        try {
          const userRef = doc(db, 'users', firebaseUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: firebaseUser.uid,
              email: (firebaseUser.email || '').slice(0, 200),
              displayName: (firebaseUser.displayName || 'Pengguna Keluarga').slice(0, 120),
              ...(firebaseUser.photoURL ? { photoURL: firebaseUser.photoURL.slice(0, 500) } : {}),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(userRef, {
              email: (firebaseUser.email || '').slice(0, 200),
              displayName: (firebaseUser.displayName || 'Pengguna Keluarga').slice(0, 120),
              ...(firebaseUser.photoURL ? { photoURL: firebaseUser.photoURL.slice(0, 500) } : {}),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.error('User profile sync error:', err);
        }
      } else {
        setMembers([]);
        setCheckups([]);
        setAdviceByMember({});
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  // Real-time cloud sync for family members, checkups, and saved AI advice
  useEffect(() => {
    if (!authReady || !uid) return;
    setLoadingData(true);
    setFirestoreError(null);

    const membersPath = `users/${uid}/members`;
    const checkupsPath = `users/${uid}/checkups`;
    const recsPath = `users/${uid}/recommendations`;

    const membersQ = query(
      collection(db, membersPath),
      where('ownerId', '==', uid),
      limit(50)
    );

    const checkupsQ = query(
      collection(db, checkupsPath),
      where('ownerId', '==', uid),
      limit(250)
    );

    const recsQ = query(
      collection(db, recsPath),
      where('ownerId', '==', uid),
      limit(50)
    );

    const unsubMembers = onSnapshot(
      membersQ,
      (snap) => {
        const list: FamilyMember[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            name: data.name,
            relation: data.relation,
            gender: data.gender,
            age: Number(data.age),
            heightCm: Number(data.heightCm),
            medicalHistory: Array.isArray(data.medicalHistory) ? data.medicalHistory : [],
            notes: data.notes,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        list.sort((a, b) => a.name.localeCompare(b.name));
        setMembers(list);
        setLoadingData(false);
      },
      (err) => {
        setLoadingData(false);
        setFirestoreError(err.message);
        handleFirestoreError(err, OperationType.LIST, membersPath);
      }
    );

    const unsubCheckups = onSnapshot(
      checkupsQ,
      (snap) => {
        const list: HealthCheckup[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: data.ownerId,
            memberId: data.memberId,
            checkDate: data.checkDate,
            weightKg: typeof data.weightKg === 'number' ? data.weightKg : undefined,
            systolic: typeof data.systolic === 'number' ? data.systolic : undefined,
            diastolic: typeof data.diastolic === 'number' ? data.diastolic : undefined,
            heartRate: typeof data.heartRate === 'number' ? data.heartRate : undefined,
            bloodSugar: typeof data.bloodSugar === 'number' ? data.bloodSugar : undefined,
            bloodSugarMode: data.bloodSugarMode || 'sewaktu',
            cholesterol: typeof data.cholesterol === 'number' ? data.cholesterol : undefined,
            uricAcid: typeof data.uricAcid === 'number' ? data.uricAcid : undefined,
            notes: data.notes,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        // Sort ascending by date for charts; components can reverse for logs
        list.sort((a, b) => a.checkDate.localeCompare(b.checkDate));
        setCheckups(list);
      },
      (err) => {
        setFirestoreError(err.message);
        handleFirestoreError(err, OperationType.LIST, checkupsPath);
      }
    );

    const unsubRecs = onSnapshot(
      recsQ,
      (snap) => {
        const map: Record<string, HealthAdvice> = {};
        for (const d of snap.docs) {
          const data = d.data();
          map[d.id] = {
            id: d.id,
            ownerId: data.ownerId,
            memberId: data.memberId,
            summary: data.summary,
            foodsToEat: Array.isArray(data.foodsToEat) ? data.foodsToEat : [],
            foodsToAvoid: Array.isArray(data.foodsToAvoid) ? data.foodsToAvoid : [],
            exercisePlan: Array.isArray(data.exercisePlan) ? data.exercisePlan : [],
            warnings: Array.isArray(data.warnings) ? data.warnings : [],
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        }
        setAdviceByMember(map);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, recsPath);
      }
    );

    return () => {
      unsubMembers();
      unsubCheckups();
      unsubRecs();
    };
  }, [authReady, uid]);

  // CRUD: Add Family Member
  const addMember = useCallback(
    async (input: Omit<FamilyMember, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) throw new Error('User belum login.');
      const path = `users/${uid}/members`;
      const payload: Record<string, unknown> = {
        ownerId: uid,
        name: input.name.trim().slice(0, 80),
        gender: input.gender,
        age: Math.min(130, Math.max(1, Number(input.age))),
        heightCm: Math.min(250, Math.max(50, Number(input.heightCm))),
        medicalHistory: input.medicalHistory.slice(0, 15).map((s) => s.trim().slice(0, 60)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (input.relation?.trim()) {
        payload.relation = input.relation.trim().slice(0, 40);
      }
      if (input.notes?.trim()) {
        payload.notes = input.notes.trim().slice(0, 300);
      }
      try {
        const docRef = await addDoc(collection(db, path), payload);
        return docRef.id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [uid]
  );

  // CRUD: Update Family Member
  const updateMember = useCallback(
    async (
      memberId: string,
      input: Omit<FamilyMember, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
    ) => {
      if (!uid) throw new Error('User belum login.');
      const path = `users/${uid}/members/${memberId}`;
      const payload: Record<string, unknown> = {
        name: input.name.trim().slice(0, 80),
        relation: input.relation?.trim() ? input.relation.trim().slice(0, 40) : deleteField(),
        gender: input.gender,
        age: Math.min(130, Math.max(1, Number(input.age))),
        heightCm: Math.min(250, Math.max(50, Number(input.heightCm))),
        medicalHistory: input.medicalHistory.slice(0, 15).map((s) => s.trim().slice(0, 60)),
        notes: input.notes?.trim() ? input.notes.trim().slice(0, 300) : deleteField(),
        updatedAt: serverTimestamp(),
      };
      try {
        await updateDoc(doc(db, path), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [uid]
  );

  // CRUD: Delete Family Member + Cascade Delete their checkups and advice
  const deleteMember = useCallback(
    async (memberId: string) => {
      if (!uid) throw new Error('User belum login.');
      const memberPath = `users/${uid}/members/${memberId}`;
      try {
        const batch = writeBatch(db);
        const memberCheckups = checkups.filter((c) => c.memberId === memberId);
        for (const c of memberCheckups) {
          batch.delete(doc(db, `users/${uid}/checkups/${c.id}`));
        }
        if (adviceByMember[memberId]) {
          batch.delete(doc(db, `users/${uid}/recommendations/${memberId}`));
        }
        batch.delete(doc(db, memberPath));
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, memberPath);
      }
    },
    [uid, checkups, adviceByMember]
  );

  // CRUD: Add Health Checkup
  const addCheckup = useCallback(
    async (input: Omit<HealthCheckup, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) throw new Error('User belum login.');
      const path = `users/${uid}/checkups`;
      const payload: Record<string, unknown> = {
        ownerId: uid,
        memberId: input.memberId,
        checkDate: input.checkDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (input.weightKg !== undefined) payload.weightKg = input.weightKg;
      if (input.systolic !== undefined) payload.systolic = input.systolic;
      if (input.diastolic !== undefined) payload.diastolic = input.diastolic;
      if (input.heartRate !== undefined) payload.heartRate = input.heartRate;
      if (input.bloodSugar !== undefined) {
        payload.bloodSugar = input.bloodSugar;
        payload.bloodSugarMode = input.bloodSugarMode || 'sewaktu';
      }
      if (input.cholesterol !== undefined) payload.cholesterol = input.cholesterol;
      if (input.uricAcid !== undefined) payload.uricAcid = input.uricAcid;
      if (input.notes?.trim()) payload.notes = input.notes.trim().slice(0, 300);

      try {
        const docRef = await addDoc(collection(db, path), payload);
        return docRef.id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [uid]
  );

  // CRUD: Delete Health Checkup
  const deleteCheckup = useCallback(
    async (checkupId: string) => {
      if (!uid) throw new Error('User belum login.');
      const path = `users/${uid}/checkups/${checkupId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid]
  );

  // Save AI Advice to Firestore for real-time cross-device sync
  const saveHealthAdvice = useCallback(
    async (
      memberId: string,
      advice: Omit<HealthAdvice, 'id' | 'ownerId' | 'memberId' | 'createdAt' | 'updatedAt'>
    ) => {
      if (!uid) throw new Error('User belum login.');
      const path = `users/${uid}/recommendations/${memberId}`;
      try {
        const existing = adviceByMember[memberId];
        if (existing) {
          await updateDoc(doc(db, path), {
            summary: advice.summary.slice(0, 1500),
            foodsToEat: advice.foodsToEat.slice(0, 20).map((s) => s.slice(0, 250)),
            foodsToAvoid: advice.foodsToAvoid.slice(0, 20).map((s) => s.slice(0, 250)),
            exercisePlan: advice.exercisePlan.slice(0, 15).map((s) => s.slice(0, 250)),
            warnings: advice.warnings.slice(0, 10).map((s) => s.slice(0, 250)),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, path), {
            ownerId: uid,
            memberId,
            summary: advice.summary.slice(0, 1500),
            foodsToEat: advice.foodsToEat.slice(0, 20).map((s) => s.slice(0, 250)),
            foodsToAvoid: advice.foodsToAvoid.slice(0, 20).map((s) => s.slice(0, 250)),
            exercisePlan: advice.exercisePlan.slice(0, 15).map((s) => s.slice(0, 250)),
            warnings: advice.warnings.slice(0, 10).map((s) => s.slice(0, 250)),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [uid, adviceByMember]
  );

  return {
    user,
    authReady,
    members,
    checkups,
    adviceByMember,
    loadingData,
    firestoreError,
    addMember,
    updateMember,
    deleteMember,
    addCheckup,
    deleteCheckup,
    saveHealthAdvice,
  };
}
