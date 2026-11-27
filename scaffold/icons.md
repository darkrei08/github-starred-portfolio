# README icon and badge sources

This is a source policy, not a requirement to add icons to every README.

## Preferred sources

| Source | Format for this scaffold | Use | License / caution |
| --- | --- | --- | --- |
| GitHub emoji shortcodes | GitHub-rendered text | Small semantic markers in headings or callouts | Use sparingly; never as the only signal |
| [OpenMoji](https://github.com/hfg-gmuend/openmoji) | PNG exports (72×72 or 618×618) | A small, meaningful raster accent | CC BY-SA 4.0; retain attribution and ShareAlike terms |
| [Shields.io](https://shields.io/docs/) | Raster badge endpoint when SVG is not wanted | Factual build, license, release, or platform signal | Prefer a small number; dynamic endpoints can fail or rate-limit |
| Repository-local PNG/WebP | Committed asset | Brand-specific or product-specific image | Confirm provenance and license before adding |

## Explicitly avoid

- Hand-authored inline SVG icons.
- Unlicensed icon packs copied into a repository.
- Remote base64 images.
- Animated GIFs used only as decoration.
- A wall of language badges that says nothing about the project.
- Unverified star/view/fork counters presented as achievements.

## OpenMoji attribution

If an OpenMoji asset is used, add this to the README or an adjacent attribution file:

> Emoji artwork by [OpenMoji](https://openmoji.org/), licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Example

```markdown
<p align="center">
  <img src="https://raw.githubusercontent.com/hfg-gmuend/openmoji/master/color/72x72/1F4DA.png" width="32" alt="Open book">
</p>
```

Prefer a local, pinned asset over a mutable remote URL when the icon is important to the README's identity.
