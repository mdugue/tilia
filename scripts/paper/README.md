# Paper scenes

The paper world of the version pictures as code: small landscapes of cut paper with rows of terraces, portraits and gold threads. They are rendered with Blender as a Python module, without a window.

| Scenes | For |
| --- | --- |
| `app-*` | the empty pages and the welcome of the app (`packages/ui/src/assets/paper`), transparent with their shadow |
| `ahnenschwund`, `centimorgan`, `cousin2`, `faecher`, `forms`, `kekule` | the drawings of the lexicon (`apps/site/public/lexicon`) |
| `add-relatives`, `backup`, `kinship`, `open-gedcom`, `views` | opening and thumbnail of the tutorials (`apps/video/public/paper`) |
| `0.7.0` | the picture at the top of a version (`apps/site/public/heroes`), 1920 × 1200 |

No picture holds a word: one rendering serves all five languages. The scenes of the lexicon write beside their picture where the words belong (`<name>.json`, shares of width and height), and the page sets them as text.

```sh
python -m venv ~/paper && ~/paper/bin/pip install bpy contourpy shapely numpy pillow opencv-python-headless
cd scripts/paper
python scenes.py app-tree 960 720 48 out/app-tree.png      # one picture
mkdir -p out/kinship-some
python scenes.py kinship 1280 720 6 out/kinship-some 0 72 72 2   # every second frame of a flight of 72
python scenes.py kinship 1280 720 6 out/kinship-some 71 72 72    # and its last
python between.py kinship out/kinship-some 72 80 out/kinship     # 80 frames for the video, filled up
python publish.py app out                                  # into the app
python publish.py lexicon out                              # into the site
```

A picture takes about a minute on four cores, a frame of a flight about ten seconds, so only some are rendered and `between.py` works out the others from the known way of the camera. Look at drafts first (640 × 400 at 8 samples).

What makes the look: thin sheets a few millimetres apart, soft wide light, muted tones, at most one gold thread, faces only from the demo family. A new motif shows a thing, not a pattern; for the app it stays recognisable at 13 rem.
