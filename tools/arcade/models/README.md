# Machines built in Blender

Some of the arcade's machines are modelled in Blender instead of being assembled from
plain shapes in the page. Blender gives real cut-outs (slots, wells, recesses), bevels on
every edge, and a baked picture of where parts shade each other.

Each script here builds one machine and writes it to `arcade/assets/models/` as a `.glb`
file, which is committed. Nothing here runs when the site is built or deployed.

To rebuild one after changing its script:

    pip install bpy          # Blender as a Python module, no screen needed
    python3 tools/arcade/models/pinball.py
    python3 tools/arcade/models/pinball.py --preview /tmp/pinball.png   # and a quick picture of it

- `kit.py`: the shared helpers (boxes, cylinders, rods, cut-outs, the shading bake, export).
- `cabinet.py`: the five project cabinet shapes, and the joystick, buttons, trackball, spinner and keys set out on them. The shapes must match `FORMS` in `arcade/js/cabinet.js`.
- `pinball.py`: the pinball table.
- `ring.py`: Round Trip, the stop-the-light ticket game.
- `hoops.py`: Last Second Shot, one basketball lane.
- `back.py`: the prize counter, the prize wall, the change machine, the air hockey table and the ten small prizes in the case.
- `floor.py`: the claw crane, the sit-down racer, the ball-roll alley and the plush toys.

In a model, a material whose name starts with `art_` is a blank face the page fills with a
picture or lettering, and one starting with `tint_` is recoloured per machine
(`arcade/js/model.js`). A part named `move_` stays separate so the page can move it.
