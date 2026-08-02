import pathlib, base64, zlib

PRESENTATION_DIR = pathlib.Path(r"c:\Users\amand\Downloads\qms\presentation")
PRESENTATION_DIR.mkdir(exist_ok=True)

# Full presentation HTML - written directly
html_content = ""
# We write in chunks to avoid any escaping issues
parts = []

# Part 1: DOCTYPE + head
parts.append("""<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>QueueFlow - Smart Queue Management System | UID 104</title>\n  <link rel="preconnect" href="https://fonts.googleapis.com" />\n  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />\n""")

print("Part 1 built:", len(parts[0]), "chars")

html_content = "".join(parts)
print("Total so far:", len(html_content))
out = PRESENTATION_DIR / "gen_test.html"
out.write_text(html_content, encoding="utf-8")
print("Written:", out.stat().st_size, "bytes")
