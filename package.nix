# SPDX-License-Identifier: AGPL-3.0-or-later
# Night Owl Food Truck. Copyright (C) 2026 Carol and Josh (jhdrummer3).
{ lib, stdenv, gjs, gtk3, gobject-introspection, wrapGAppsHook3, gst_all_1, at-spi2-core, libsoup_3, glib-networking
, gsettings-desktop-schemas, python3, espeak-ng, procps, piper-tts }:

stdenv.mkDerivation {
  pname = "night-owl-food-truck";
  version = "1.0.0";
  src = lib.cleanSource ./.;
  nativeBuildInputs = [ wrapGAppsHook3 gobject-introspection ];
  buildInputs = [ gjs gtk3 at-spi2-core libsoup_3 glib-networking gsettings-desktop-schemas
    gst_all_1.gstreamer gst_all_1.gst-plugins-base gst_all_1.gst-plugins-good ];
  dontBuild = true;
  installPhase = ''
    runHook preInstall
    d=$out/share/night-owl-food-truck
    mkdir -p $d/www $d/linux $out/bin
    cp www/people.js www/sounds.js www/kitchen.js www/game.js www/draw.js $d/www/
    cp linux/main.js linux/makesounds.js linux/away.js linux/speak_helper.py linux/app_voices.py $d/linux/
    cat > $out/bin/night-owl-food-truck <<SH
    #!${stdenv.shell}
    exec ${gjs}/bin/gjs $d/linux/main.js "\$@"
    SH
    chmod +x $out/bin/night-owl-food-truck
    install -Dm644 data/org.sona.NightOwlFoodTruck.desktop $out/share/applications/org.sona.NightOwlFoodTruck.desktop
    install -Dm644 data/org.sona.NightOwlFoodTruck.svg $out/share/icons/hicolor/scalable/apps/org.sona.NightOwlFoodTruck.svg
    runHook postInstall
  '';
  preFixup = ''
    gappsWrapperArgs+=(--prefix PATH : ${lib.makeBinPath [ python3 espeak-ng procps gjs ]} --set-default BP_PIPER ${piper-tts}/bin/piper)
  '';
  meta = {
    description = "Night Owl Food Truck: run a late-night food truck by ear, with a fryer basket in each ear. An accessible audio game";
    license = lib.licenses.agpl3Plus;
    mainProgram = "night-owl-food-truck";
    platforms = lib.platforms.linux;
  };
}
