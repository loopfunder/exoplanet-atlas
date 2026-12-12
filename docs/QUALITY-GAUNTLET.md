# Reviewing a planet

An independently checked record should let a reader trace a value from the planet page back to the archive. Use [Proxima Cen b](../data/d001/data.json) to practise the checks below.

## Trace one measurement

1. Match the planet and its host to the [NASA archive entry](https://exoplanetarchive.ipac.caltech.edu/overview/Proxima%20Cen%20b). Confirm the correct companion letter, including on a multiple-planet system.
2. Follow [the importer](../tools/fetch-exoplanets.mjs) to the composite row. In this record, the host is 1.30119 parsecs away. Multiplying by 3.26156 and rounding to three decimal places gives 4.244 light-years. Keep each quantity in the units specified by its field.
3. Check the [composite table notes](https://exoplanetarchive.ipac.caltech.edu/docs/pscp_about.html) and the [field definitions](https://exoplanetarchive.ipac.caltech.edu/docs/API_PS_columns.html) before interpreting a number. Some radii are estimated from mass. A missing measurement must stay distinguishable from zero.
4. Verify the canonical source row with the same fields and serialiser as the importer. Its UTF-8 length and SHA-256 must agree with `source_bytes` and `source_sha256`. The record has a separate digest. The overview page is for readers.

## Rebuild and inspect

```sh
npm run rubric -- data/d001/data.json
npm run check -- --all
npm run build
npm test
```

The rubric checks key order, file size, final newline, licence and the original-work declaration. A high score cannot establish scientific accuracy. Only attest to work you can release under CC0. For a blind assignment, work from the assigned evidence independently.

Open the result on a narrow screen. Compare a planet smaller than Earth with a much larger one. Earth must keep its label and every globe within the same figure must share a diameter scale. The two enamel models illustrate relative size. The appearance of a real planet cannot be inferred from its radius.

To reproduce the model art, run the Blender command in [render-size-models.py](../tools/render-size-models.py). The web page scales the two identically framed images. They are separate from the data files.
