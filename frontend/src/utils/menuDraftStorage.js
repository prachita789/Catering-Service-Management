const STORAGE_KEY = "caterease.menuDraft.v1";

export const isValidId = (id) =>
  typeof id === "string" && /^[0-9a-f]{24}$/i.test(id);

export const normalizeMenuIds = (ids) => {
  if (!Array.isArray(ids)) return [];

  return [
    ...new Set(
      ids.filter(isValidId).map((id) => id.toLowerCase())
    ),
  ];
};

export const emptyMenuDraft = (ownerId = null) => ({
  ownerId,
  menuIds: [],
});

export const clearMenuDraft = () => {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn("Unable to clear menu draft:", error);
  }
};

export const readMenuDraft = () => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);

    if (!raw) return emptyMenuDraft();

    const draft = JSON.parse(raw);

    if (
      !draft ||
      !Array.isArray(draft.menuIds) ||
      (draft.ownerId !== null && !isValidId(draft.ownerId))
    ) {
      return emptyMenuDraft();
    }

    return {
      ownerId: draft.ownerId?.toLowerCase() ?? null,
      menuIds: normalizeMenuIds(draft.menuIds),
    };
  } catch {
    return emptyMenuDraft();
  }
};

export const saveMenuDraft = (draft) => {
  try {
    const menuIds = normalizeMenuIds(draft.menuIds);

    if (menuIds.length === 0) {
      clearMenuDraft();
      return;
    }

    if (
      draft.ownerId !== null &&
      !isValidId(draft.ownerId)
    ) {
      return;
    }

    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ownerId: draft.ownerId?.toLowerCase() ?? null,
        menuIds,
      })
    );
  } catch (error) {
    console.warn("Unable to save menu draft:", error);
  }
};