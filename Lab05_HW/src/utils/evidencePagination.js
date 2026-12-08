export function deriveEvidencePage(
  evidenceList,
  filterTag,
  filterStage,
  currentPage,
  pageSize
) {
  const size =
    Number.isInteger(pageSize) && pageSize > 0
      ? pageSize
      : 12;

  const filteredItems = evidenceList.filter((item) => {
    const matchesPlayer =
      !filterTag || item.playerTag === filterTag;

    const matchesStage =
      !filterStage || item.stage === filterStage;

    return matchesPlayer && matchesStage;
  });

  const totalItems = filteredItems.length;
  const totalPages = Math.ceil(totalItems / size);

  const requestedPage =
    Number.isInteger(currentPage) && currentPage > 0
      ? currentPage
      : 1;

  const safePage = Math.min(
    requestedPage,
    Math.max(1, totalPages)
  );

  const start = (safePage - 1) * size;

  const visibleItems = filteredItems.slice(
    start,
    start + size
  );

  return {
    visibleItems,
    totalItems,
    totalPages,
    safePage,
  };
}
