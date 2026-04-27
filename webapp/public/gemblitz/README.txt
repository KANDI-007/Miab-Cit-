Gem Blitz — fichiers optionnels :

  music.mp3     → musique en boucle (bouton haut-parleur en haut à droite).
                  Tu peux le placer soit dans webapp/public/gemblitz/music.mp3,
                  soit dans webapp/src/gemblitz/music.mp3 (recommandé : bundlé par Vite).
  bg-landscape.svg → déjà fourni ; tu peux remplacer par une image (jpg/png) et
                    modifier dans webapp/src/gemblitz/styles/gemblitz.css
                    la règle .gb-bg-scene (url('/gemblitz/ton-fichier.jpg'))

Sans music.mp3 : une petite mélodie est générée par le navigateur quand la musique est activée.
