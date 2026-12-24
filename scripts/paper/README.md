# Paper scenes

The paper world of the version pictures as code: small landscapes of cut paper with rows of terraces, portraits and gold threads. They are rendered with Blender as a Python module, without a window.

| Scenes | For |
| --- | --- |
| `app-*` | the empty pages and the welcome of the app (`packages/ui/src/assets/paper`), transparent with their shadow |
| `ahnenschwund`, `centimorgan`, `cousin2`, `faecher`, `forms`, `kekule` | the drawings of the lexicon (`apps/site/public/lexicon`) |
| `add-relatives`, `backup`, `kinship`, `open-gedcom`, `views` | opening and thumbnail of the tutorials (`apps/video/public/paper`) |

No picture holds a word: one rendering serves all five languages. The scenes of the lexicon write beside their picture where the words belong (`<name>.json`, shares of width and height), and the page sets them as text.

```sh
python -m venv ~/paper && ~/paper/bin/pip install bpy contourpy shapely numpy pillow
cd scripts/paper
python scenes.py app-tree 960 720 48 out/app-tree.png      # one picture
python scenes.py kinship 1280 720 6 out/kinship 0 72 72    # frames 0 to 71 of a flight of 72
python publish.py app out                                  # into the app
python publish.py lexicon out                              # into the site
```

A picture takes about a minute on four cores, a frame of a flight about ten seconds. Look at drafts first (640 × 400 at 8 samples).

What makes the look: thin sheets a few millimetres apart, soft wide light, muted tones, at most one gold thread, faces only from the demo family. A new motif shows a thing, not a pattern; for the app it stays recognisable at 13 rem.
