// After a row moves to another section, the button that was pressed is gone and
// keyboard users would be sent back to the top. Follow the row instead, or go
// to the page heading if the row is now hidden.
export function focusRow(id: string) {
  setTimeout(() => {
    const isVisible = (element: HTMLElement) => element.offsetParent !== null;
    const row = document.getElementById(`row-${id}`);
    const target =
      row && isVisible(row)
        ? row
        : [...document.querySelectorAll<HTMLElement>("main h1")].find(
            isVisible,
          );
    target?.focus();
  }, 50);
}
