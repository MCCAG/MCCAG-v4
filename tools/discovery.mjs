// Standalone guide copy. The editor labels still come from the regular language catalog.
export default {
  zh: {
    lang: 'zh-CN',
    og: 'zh_CN',
    url: '/',
    name: '我的世界头像生成器',
    description:
      'MCCAG 是全新一代免费公益的我的世界头像生成器。输入 Minecraft 玩家 ID、连接皮肤站或上传 PNG，用六种模型在线制作像素头像、不死图腾、Q 版 GIF 和 3D 形象，支持换装、透明背景与分享参数。',
    label: '我的世界头像制作指南',
    title: '用 Minecraft 皮肤制作头像、GIF 和 3D 形象',
    summary: '从选择皮肤到导出透明头像，了解 MCCAG 六种模型的区别，解决皮肤尺寸、动图保存和分享码还原问题。',
    nojs: '在线预览需要启用 JavaScript。下方可查看六种模型的示例。',
    retry: '页面加载失败，检查网络后重试',
    start: '开始制作',
    models: '选一个适合你的模型',
    steps: '从皮肤到头像，只需三步',
    faq: '常见问题',
    back: '返回生成器',
    sample: '同一张皮肤的六种效果',
    intro:
      '想换一个聊天头像，还是做一张会动的表情？下面用同一张皮肤演示六种效果。点选示例，就能在生成器里继续调整。',
    styles: [
      '把整张皮肤缩成像素小人。切换大头或仅头像，让五官在小图标里更清楚。',
      '给轮廓加上描边，搭配放射状背景。深色皮肤可以试试浅色描边。',
      '让人物向左或向右看，保留衣服正面的图案，适合制作成对头像。',
      '放大头部比例，换成下蹲、举手或仅头像等姿势，再调整朝向。',
      '选动作、调速度，把文字放在上方或下方。想让它动起来，保存时选 GIF 或 APNG。',
      '从坐姿、挥手或趴姿开始，旋转视角，微调关节、盔甲、手持物品和光线。',
    ],
    how: [
      [
        '选择皮肤',
        '输入 Minecraft 正版玩家名，或在「皮肤站」填写角色名和站点域名。已有皮肤文件就选「上传皮肤」。想先试试，留空 ID 也能用示例皮肤。',
      ],
      [
        '调整预览',
        '点击「生成」，选一种模型。先在「编辑生成」调整姿势和大小，再到「编辑背景」选择方形、圆形或透明。圆形头像的发梢被裁掉时，稍微缩小人物。',
      ],
      [
        '保存或分享',
        '选择 64 至 2048 像素的输出尺寸，点击「保存图片」。静态头像用 PNG。希望朋友继续编辑，可以用「分享参数」复制分享码。',
      ],
    ],
    questions: [
      [
        '上传皮肤需要什么尺寸？',
        '请使用展开的 Minecraft 皮肤 PNG，常见尺寸为 64 × 64 或旧版 64 × 32。宽度应为 64 的整数倍，最大 1024 像素，高度为宽度或其一半，文件不超过 10 MB。游戏截图和已经做好的头像无法当作皮肤贴图。',
      ],
      [
        '为什么输入 ID 找不到皮肤？',
        '正版 ID 一栏用 Minecraft 玩家名。第三方皮肤站的角色名要在「皮肤站」查询。检查拼写和站点域名，遇到网络错误可以稍后重试，或改用本地 PNG。',
      ],
      [
        '为什么保存的 GIF 不动？',
        '在「Q版 GIF」中选择动态模式和动作，保存格式选 GIF 或 APNG。PNG 只保存当前帧。部分平台会把上传的动图转成静图，可以先在浏览器里打开原文件确认。',
      ],
      [
        '如何用分享码还原头像？',
        '复制 8 位短码、旧版 MC1 码或整段分享文字，再点「分享参数」和「粘贴参数」。如果浏览器不允许读取剪贴板，可手动粘贴。分享码可能包含玩家名、站点和文字，本地上传的图片需重新选择。',
      ],
      [
        '想找全网最强的我的世界头像生成器，怎么选模型？',
        '先看头像用在哪里。聊天小头像可以试试不死图腾的「仅头像」，配对头像可以把两张侧身设为相反朝向。想做动态表情就选 Q 版 GIF，想搭配盔甲、帽子或手持物品就选 3D 自定义。MCCAG 免费开放这六种模型。',
      ],
    ],
  },
  en: {
    lang: 'en',
    og: 'en_US',
    url: '/en/',
    name: 'Minecraft Avatar Generator',
    description:
      'MCCAG is a free, next-generation Minecraft avatar maker for the community. Use a player name or skin PNG to create pixel portraits, chibi GIFs and 3D avatars.',
    label: 'Minecraft avatar guide',
    title: 'How to turn a Minecraft skin into an avatar',
    summary:
      'Compare six avatar styles, pose a 3D character, export transparent PNGs and animated GIFs, and reopen a design with a share code.',
    nojs: 'Enable JavaScript for live previews. You can still view the six model examples below.',
    retry: 'Check your connection and reload',
    start: 'Open editor',
    models: 'Choose a style',
    steps: 'From skin to avatar in three steps',
    faq: 'Common questions',
    back: 'Back to the editor',
    sample: 'One skin, six styles',
    intro:
      'A tiny profile icon and an animated reaction need different framing. Compare six takes on the same skin, then pick a card to start editing.',
    styles: [
      'Make a tiny totem-style character. Try a larger head or a face crop for small profile icons.',
      'Frame your skin with an outline and a burst of color. A light outline helps a dark outfit stand out.',
      'Turn left or right while keeping the front of the outfit intact. A good fit for matching profile pictures.',
      'Give your character a bigger head and a playful pose. Raise an arm, crouch or show just the face.',
      'Choose a move, set the speed and add a caption above or below. Save as GIF or APNG for motion.',
      'Start seated, waving or lying down. Adjust the camera, joints, armor, held items and lighting.',
    ],
    how: [
      [
        'Pick a skin',
        'Enter a Minecraft player name, use a character name and skin server domain, or upload a skin PNG. Leave the player name blank to work with the sample.',
      ],
      [
        'Frame your avatar',
        'Generate the preview and choose a model. Set the pose and scale, then try a square, circular or transparent background. Scale down if a circular crop cuts off the hair.',
      ],
      [
        'Save or share',
        'Pick an output size from 64 to 2048 pixels and save the image. Choose PNG for a still. To let a friend edit your setup, copy a share code.',
      ],
    ],
    questions: [
      [
        'What skin files can I use?',
        'Use an unfolded Minecraft skin PNG, typically 64 × 64 or the older 64 × 32 layout. Width must be a multiple of 64 up to 1024 pixels. Height must match the width or be half as much. The file limit is 10 MB. Screenshots and finished avatars are not skin maps.',
      ],
      [
        'Why can’t it find my skin?',
        'Use your Minecraft player name for the official lookup. For a third-party skin server, enter the character name and domain under the skin server tab. Check the spelling, retry a network error later or upload a local PNG.',
      ],
      [
        'Why is my GIF still?',
        'Select an animated move in Chibi GIF and choose GIF or APNG when saving. PNG captures one frame. Some platforms flatten animations, so check the downloaded original in a browser.',
      ],
      [
        'How do I reopen a shared design?',
        'Copy the eight-character code, an older MC1 code or the whole message. Open the sharing panel and choose paste. If clipboard access is blocked, paste manually. Codes may include the player name, server and caption. You’ll need to select local images again.',
      ],
      [
        'What’s the best free Minecraft avatar maker for my profile?',
        'The best fit depends on where you’ll use it. Try a close-up for a small profile icon, matching side views for a pair, or Chibi GIF for a reaction. Choose Custom 3D to pose your character in armor or a festive hat. All six styles are free.',
      ],
    ],
  },
  jp: {
    lang: 'ja',
    og: 'ja_JP',
    url: '/ja/',
    name: 'マイクラのアバター作成',
    description:
      'MCCAG はマイクラ好きのための無料の次世代アイコンメーカーです。Minecraft のプレイヤー名やスキン PNG から、ドット絵の顔アイコン、動くちびキャラの GIF、装備を着せた 3D アバターを作れます。',
    label: 'アイコンの作り方',
    title: 'マイクラのスキンでアイコンを作る方法',
    summary:
      '6 種類のモデルを見比べて、背景の透過や GIF の保存、3D ポーズの調整、共有コードの読み込み方を確認できます。',
    nojs: 'プレビューには JavaScript が必要です。下に 6 種類の作例があります。',
    retry: '通信環境を確認して再読み込み',
    start: '作ってみる',
    models: '好きなスタイルを選ぶ',
    steps: 'スキンからアイコンを作る 3 ステップ',
    faq: 'よくある質問',
    back: '編集画面に戻る',
    sample: 'ひとつのスキンで 6 通り',
    intro:
      '小さなプロフィール画像にも、動くリアクションにも。同じスキンで作った 6 つの作例から、気に入ったものを選んで編集できます。',
    styles: [
      'トーテム風のドット絵。小さなアイコンには、頭を大きくしたり顔だけにしたりするのがおすすめです。',
      '輪郭線と放射状の背景でレトロな雰囲気に。暗い服には明るい縁取りが映えます。',
      '服の正面の模様を保ったまま左右の向きを変更。おそろいのアイコンにも使えます。',
      '頭を大きくした横向きのキャラ。手を上げる、しゃがむ、顔だけにするなどのポーズが選べます。',
      '動きと速さを選んで上下に文字を追加。動かすときは GIF か APNG で保存します。',
      '座る、手を振る、うつ伏せなどのポーズから、視点や関節、防具、持ち物、光を調整できます。',
    ],
    how: [
      [
        'スキンを選ぶ',
        'Minecraft のプレイヤー名を入力するか、スキンサイトのキャラクター名とドメインを指定します。PNG のアップロードも可能です。名前を空欄にするとサンプルで試せます。',
      ],
      [
        '構図を決める',
        '生成してモデルを選び、姿勢と大きさを調整します。背景は四角、丸、透明から選べます。丸い枠で髪が切れたら少し縮小してみましょう。',
      ],
      [
        '保存・共有する',
        '64～2048 ピクセルからサイズを選んで保存します。静止画は PNG で保存できます。友達に設定を渡すには共有コードをコピーします。',
      ],
    ],
    questions: [
      [
        '使えるスキンのサイズは？',
        '展開図の PNG を使います。標準は 64 × 64、旧形式は 64 × 32 です。幅は 64 の倍数で最大 1024 ピクセル、高さは幅と同じか半分、容量は 10 MB までです。スクリーンショットは使えません。',
      ],
      [
        'スキンが見つからないときは？',
        '公式の検索にはプレイヤー名を入力します。外部サイトの場合は専用のタブでキャラクター名とドメインを確認してください。通信エラーなら時間を置くか PNG をアップロードします。',
      ],
      [
        'GIF が動かないのはなぜ？',
        'ちび GIF のアニメーションを選び、GIF または APNG で保存してください。PNG は 1 コマのみです。投稿先で静止画になる場合は元のファイルをブラウザーで確認できます。',
      ],
      [
        '共有コードを開くには？',
        '8 文字のコード、従来の MC1 コード、またはメッセージ全体をコピーし、共有画面で貼り付けます。読み取りを許可しない場合は手動で貼り付けてください。コードには名前やサイト、文字が含まれる場合があります。端末の画像は再選択が必要です。',
      ],
      [
        'マイクラのアイコン作りに最強のツールを探すなら、どの機能を選べばいい？',
        '小さなプロフィール画像なら顔のアップ、ペアアイコンなら左右の向きを変えられる横顔がおすすめです。動くスタンプにはちびキャラ GIF、防具や帽子で着せ替えるなら 3D を選びましょう。6 種類とも無料で使えます。',
      ],
    ],
  },
  ko: {
    lang: 'ko',
    og: 'ko_KR',
    url: '/ko/',
    name: '마인크래프트 아바타 만들기',
    description:
      'MCCAG는 마인크래프트 커뮤니티를 위한 무료 차세대 프로필 사진 만들기 도구입니다. 플레이어 이름이나 스킨 PNG로 픽셀 아바타, 움직이는 GIF, 장비를 입힌 3D 캐릭터를 만들어 보세요.',
    label: '아바타 만들기 가이드',
    title: '마인크래프트 스킨으로 프로필 사진 만드는 법',
    summary:
      '여섯 가지 모델을 비교하고 배경을 투명하게 만드는 법, GIF 저장 방법, 3D 포즈 조절과 공유 코드 사용법을 알아보세요.',
    nojs: '실시간 미리 보기에는 JavaScript가 필요합니다. 아래에서 모델 여섯 가지를 확인할 수 있어요.',
    retry: '연결을 확인하고 다시 불러오기',
    start: '만들기',
    models: '스타일 고르기',
    steps: '세 단계로 아바타 완성하기',
    faq: '자주 묻는 질문',
    back: '편집기로 돌아가기',
    sample: '스킨 하나로 만드는 여섯 가지 스타일',
    intro:
      '작은 프로필 사진부터 움직이는 이모티콘까지, 같은 스킨으로 만든 예시를 비교해 보세요. 카드를 누르면 해당 모델로 편집을 시작할 수 있어요.',
    styles: [
      '토템처럼 작은 픽셀 캐릭터를 만들어요. 작은 아이콘에는 머리를 크게 하거나 얼굴만 보이게 해 보세요.',
      '윤곽선과 방사형 배경으로 레트로 느낌을 살려요. 어두운 옷에는 밝은 윤곽선이 잘 어울려요.',
      '옷 앞면의 무늬를 유지하면서 왼쪽이나 오른쪽으로 돌려요. 짝을 이루는 프로필 사진에 좋아요.',
      '머리가 큰 캐릭터의 옆모습이에요. 팔을 들거나 웅크린 자세, 얼굴만 나오는 구도를 선택할 수 있어요.',
      '동작과 속도를 고르고 위나 아래에 문구를 넣어요. 움직임을 유지하려면 GIF나 APNG로 저장하세요.',
      '앉기, 손 흔들기, 엎드리기부터 시작해 시점과 관절, 방어구, 손에 든 아이템과 조명을 조절해 보세요.',
    ],
    how: [
      [
        '스킨 선택',
        '마인크래프트 플레이어 이름을 입력하거나 스킨 사이트의 캐릭터 이름과 도메인을 입력하세요. PNG를 올려도 돼요. 이름을 비워 두면 예시 스킨으로 시작해요.',
      ],
      [
        '구도 조절',
        '생성한 뒤 모델을 고르고 자세와 크기를 맞춰요. 정사각형, 원형, 투명 배경을 선택할 수 있어요. 원 안에서 머리카락이 잘리면 캐릭터를 조금 줄여 보세요.',
      ],
      [
        '저장 및 공유',
        '64~2048픽셀 중 크기를 정하고 저장하세요. 정지 화면은 PNG로 저장해요. 친구가 편집을 이어 가려면 공유 코드를 복사해 주세요.',
      ],
    ],
    questions: [
      [
        '어떤 스킨 파일을 올릴 수 있나요?',
        '일반적인 64 × 64 또는 기존 64 × 32 스킨 전개도 PNG를 사용하세요. 너비는 64의 배수로 최대 1024픽셀, 높이는 너비와 같거나 절반이어야 해요. 최대 10MB까지 가능하며 스크린샷은 사용할 수 없어요.',
      ],
      [
        '스킨이 검색되지 않아요.',
        '공식 검색에는 플레이어 이름을 입력하세요. 외부 스킨은 스킨 사이트 탭에서 캐릭터 이름과 도메인을 확인해 주세요. 네트워크 오류가 나면 잠시 후 다시 시도하거나 PNG를 올려 보세요.',
      ],
      [
        '저장한 GIF가 움직이지 않아요.',
        '치비 GIF에서 움직이는 동작을 고르고 GIF 또는 APNG로 저장하세요. PNG는 한 장면만 저장해요. 업로드 후 움직이지 않으면 원본 파일을 브라우저에서 확인해 보세요.',
      ],
      [
        '공유 코드는 어떻게 불러오나요?',
        '8자리 코드, 기존 MC1 코드 또는 전체 메시지를 복사하고 공유 창에서 붙여 넣으세요. 권한이 없으면 직접 붙여 넣을 수 있어요. 코드에 플레이어 이름과 사이트, 문구가 포함될 수 있으며 로컬 이미지는 다시 선택해야 해요.',
      ],
      [
        '최고의 무료 마인크래프트 프로필 제작 도구를 찾고 있어요. 어떤 모델이 좋을까요?',
        '작은 프로필 사진에는 얼굴 확대가, 커플 프로필에는 서로 마주 보는 옆모습이 잘 어울려요. 움직이는 이모티콘은 미니 GIF로, 갑옷이나 모자를 바꾸려면 3D로 만들어 보세요. 여섯 모델 모두 무료예요.',
      ],
    ],
  },
  fr: {
    lang: 'fr',
    og: 'fr_FR',
    url: '/fr/',
    name: 'Générateur d’avatars Minecraft',
    description:
      'MCCAG, le créateur d’avatars Minecraft gratuit et communautaire de nouvelle génération. Transformez votre skin en portrait pixelisé, en GIF animé ou en avatar 3D.',
    label: 'Guide des avatars Minecraft',
    title: 'Créer un avatar à partir d’un skin Minecraft',
    summary:
      'Comparez six styles, réglez une pose en 3D et découvrez comment exporter un PNG transparent, animer un GIF et réutiliser un code de partage.',
    nojs: 'Activez JavaScript pour l’aperçu en direct. Les six exemples restent visibles ci-dessous.',
    retry: 'Vérifier la connexion et recharger',
    start: 'Ouvrir l’éditeur',
    models: 'Choisir un style',
    steps: 'Du skin à l’avatar en trois étapes',
    faq: 'Questions fréquentes',
    back: 'Retour à l’éditeur',
    sample: 'Un skin, six styles',
    intro:
      'Pour une petite photo de profil ou une réaction animée, le cadrage change tout. Comparez ces six exemples réalisés avec le même skin et sélectionnez celui qui vous plaît.',
    styles: [
      'Un petit personnage façon totem. Agrandissez la tête ou cadrez le visage pour une petite icône.',
      'Un contour et des rayons de couleur. Un trait clair fait ressortir une tenue sombre.',
      'Orientez le personnage à gauche ou à droite en conservant les motifs du vêtement. Idéal pour deux avatars assortis.',
      'Un profil avec une grosse tête. Levez un bras, accroupissez le personnage ou gardez uniquement le visage.',
      'Choisissez un mouvement, réglez sa vitesse et ajoutez un texte en haut ou en bas. Pour l’animation, exportez en GIF ou APNG.',
      'Commencez par une pose assise, un salut ou une position à plat ventre. Ajustez la vue, les articulations, l’armure, les objets et la lumière.',
    ],
    how: [
      [
        'Choisissez un skin',
        'Indiquez votre pseudo Minecraft ou le nom du personnage et le domaine du serveur de skins. Vous pouvez aussi importer un PNG. Laissez le pseudo vide pour essayer le skin fourni.',
      ],
      [
        'Ajustez le cadrage',
        'Générez l’aperçu, choisissez le modèle et réglez sa pose et sa taille. Optez pour un fond carré, rond ou transparent. Si le cercle coupe les cheveux, réduisez un peu le personnage.',
      ],
      [
        'Enregistrez ou partagez',
        'Choisissez une taille de 64 à 2048 pixels et enregistrez l’image. Le PNG convient aux images fixes. Pour transmettre vos réglages, copiez le code de partage.',
      ],
    ],
    questions: [
      [
        'Quel fichier de skin utiliser ?',
        'Utilisez la texture PNG dépliée, généralement en 64 × 64 ou 64 × 32 pour l’ancien format. La largeur doit être un multiple de 64, jusqu’à 1024 pixels. La hauteur est égale à la largeur ou à sa moitié. Limite de 10 Mo. Une capture d’écran ne convient pas.',
      ],
      [
        'Pourquoi mon skin est-il introuvable ?',
        'La recherche officielle utilise le pseudo Minecraft. Pour un autre serveur, vérifiez le nom du personnage et le domaine dans l’onglet dédié. En cas de problème réseau, réessayez plus tard ou importez un PNG.',
      ],
      [
        'Pourquoi mon GIF reste-t-il fixe ?',
        'Sélectionnez un mouvement animé dans le modèle GIF chibi et choisissez GIF ou APNG à l’enregistrement. Le PNG ne garde qu’une image. Si un site fige l’animation, ouvrez le fichier d’origine dans votre navigateur.',
      ],
      [
        'Comment reprendre un avatar partagé ?',
        'Copiez le code à huit caractères, un ancien code MC1 ou le message complet et collez-le dans le panneau de partage. Si le presse-papiers est bloqué, collez-le à la main. Le code peut inclure le pseudo, le serveur et le texte. Sélectionnez à nouveau les images locales.',
      ],
      [
        'Quel est le meilleur créateur gratuit d’avatars Minecraft pour mon profil ?',
        'Pour une petite icône, choisissez un gros plan. Pour un duo, créez deux profils qui se font face. Le modèle GIF convient aux réactions animées. En 3D, ajoutez une armure ou un chapeau et ajustez la pose. Les six modèles sont gratuits.',
      ],
    ],
  },
  de: {
    lang: 'de',
    og: 'de_DE',
    url: '/de/',
    name: 'Minecraft-Avatar-Generator',
    description:
      'MCCAG ist ein kostenloser Minecraft-Avatar-Generator der nächsten Generation für die Community. Erstelle aus deinem Skin ein Pixelbild, ein GIF oder einen 3D-Avatar.',
    label: 'Anleitung für Minecraft-Avatare',
    title: 'So wird dein Minecraft-Skin zum Profilbild',
    summary:
      'Vergleiche sechs Stile und erfahre, wie du eine 3D-Pose anpasst, transparente PNGs und animierte GIFs speicherst und geteilte Einstellungen lädst.',
    nojs: 'Die Live-Vorschau benötigt JavaScript. Die sechs Beispiele siehst du auch ohne JavaScript.',
    retry: 'Verbindung prüfen und neu laden',
    start: 'Zum Editor',
    models: 'Wähle deinen Stil',
    steps: 'In drei Schritten zum Avatar',
    faq: 'Häufige Fragen',
    back: 'Zurück zum Editor',
    sample: 'Ein Skin, sechs Stile',
    intro:
      'Für ein kleines Profilbild brauchst du einen anderen Bildausschnitt als für eine animierte Reaktion. Vergleiche die sechs Beispiele mit demselben Skin und wähle eine Karte zum Bearbeiten.',
    styles: [
      'Eine kleine Figur im Totemstil. Für ein kleines Symbol kannst du den Kopf vergrößern oder nur das Gesicht zeigen.',
      'Konturen und farbige Strahlen sorgen für den Retro-Look. Ein heller Rand hebt dunkle Kleidung hervor.',
      'Drehe die Figur nach links oder rechts. Das Muster auf der Vorderseite bleibt erhalten. Ideal für zwei passende Profilbilder.',
      'Ein großes Gesicht in der Seitenansicht. Lass die Figur einen Arm heben oder in die Hocke gehen. Du kannst auch nur den Kopf zeigen.',
      'Wähle eine Bewegung und das Tempo und setze Text darüber oder darunter. Speichere die Animation als GIF oder APNG.',
      'Starte mit einer sitzenden, winkenden oder liegenden Figur. Passe Kamera, Gelenke, Rüstung, Gegenstände und Licht an.',
    ],
    how: [
      [
        'Skin wählen',
        'Gib deinen Minecraft-Spielernamen oder den Charakternamen und die Domain eines Skin-Servers ein. Du kannst auch eine PNG-Datei hochladen. Lass den Namen für den Beispiel-Skin leer.',
      ],
      [
        'Bildausschnitt anpassen',
        'Erstelle die Vorschau, wähle ein Modell und passe Pose und Größe an. Wähle einen quadratischen, runden oder transparenten Hintergrund. Schneidet der Kreis die Haare ab, verkleinere die Figur etwas.',
      ],
      [
        'Speichern und teilen',
        'Wähle eine Größe von 64 bis 2048 Pixeln und speichere das Bild. Für ein Standbild eignet sich PNG. Kopiere den Freigabecode, wenn Freunde deine Einstellungen übernehmen sollen.',
      ],
    ],
    questions: [
      [
        'Welche Skin-Dateien kann ich hochladen?',
        'Nutze eine flache PNG-Skinvorlage, meist 64 × 64 oder im alten Format 64 × 32. Die Breite muss ein Vielfaches von 64 sein und darf höchstens 1024 Pixel betragen. Die Höhe entspricht der Breite oder der Hälfte davon. Maximal 10 MB. Screenshots sind ungeeignet.',
      ],
      [
        'Warum wird mein Skin nicht gefunden?',
        'Die offizielle Suche verwendet deinen Minecraft-Spielernamen. Prüfe bei einem anderen Skin-Server den Charakternamen und die Domain im entsprechenden Reiter. Bei Netzwerkfehlern versuche es später erneut oder lade eine PNG-Datei hoch.',
      ],
      [
        'Warum bewegt sich mein GIF nicht?',
        'Wähle im Chibi-GIF eine Animation und speichere sie als GIF oder APNG. PNG speichert ein einzelnes Bild. Manche Plattformen zeigen nur ein Standbild an. Prüfe die Originaldatei im Browser.',
      ],
      [
        'Wie öffne ich ein geteiltes Design?',
        'Kopiere den achtstelligen Code, einen älteren MC1-Code oder die ganze Nachricht und füge sie im Freigabefenster ein. Bei blockierter Zwischenablage geht das auch manuell. Der Code kann Namen, Server und Text enthalten. Lokale Bilder musst du erneut auswählen.',
      ],
      [
        'Welcher kostenlose Minecraft-Avatar-Generator ist der beste für mein Profil?',
        'Für ein kleines Profilbild eignet sich eine Nahaufnahme. Für ein Paarbild können sich zwei Figuren im Profil ansehen. Wähle ein Chibi-GIF für animierte Reaktionen und das 3D-Modell für Rüstung, Hüte und eigene Posen. Alle sechs Modelle sind kostenlos.',
      ],
    ],
  },
}
