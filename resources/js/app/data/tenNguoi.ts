// Danh từ và tên riêng chỉ người nữ, người nam (chữ thường), để đoán người nói trong lời thoại là nữ hay nam (lib/giongDoc.ts).
// Đoán sai một tên thì thêm vào đúng danh sách rồi chạy lại workflow giong-doc: câu của người đó cần file bằng giọng khác.

const tach = (chu: string) => chu.trim().split(/\s+/);

export const NGUOI_NU = new Set([
    ...tach(`
    frau mutter mama mutti oma tochter schwester tante cousine nichte enkelin freundin kollegin nachbarin dame mädchen braut witwe
    angestellte datenschutzbeauftragte
    `),
    ...tach(`
    ada adriana agnes aisha aleksandra alexandra alice alina aline amal amelie amira amy ana andrea angela angelika anita anja anke
    anna anneliese annette annika antje antonia astrid aurora ayse ayşe barbara beate bettina bianca birgit brigitte britta camila
    carina carla carmen carolin caroline cecilia charlotte chiara christa christiane christina christine clara claudia conny
    cornelia dagmar dana daniela deborah diana dilara dina doris edith ela elena eleni elfriede elif elisa elisabeth elke ella ellen
    elsa elvira emilia emily emma erika esra esther eva evelyn fatima fatma franziska frida frieda gabi gabriele gerda gisela greta
    gudrun hanna hannah hannelore heidi heike helena helga henrike hilde hoa huong ida ilse ina ines inge ingrid irene irina iris
    irma isabel isabella jana janina jasmin jennifer jessica johanna josefine julia juliane jutta karin karla karolina katarina
    katharina kathrin katja katrin kerstin kira klara lara laura layla lea leila lena leni leonie leyla lilli lilly lina linda linh
    lisa liv lotte louisa lucia lucy luisa luise lydia magda magdalena mai maike maja mara mareike margarete margit margot maria
    marianne marie marina marion marlene marta martha martina mathilde melanie merve mia michaela mila milena mina mira miriam mona
    monika nadia nadine nadja natalia natalie nele ngoc nicole nina noa nora olga olivia pamela patricia paula paulina petra phuong
    pia priya ramona rana rebecca regina renate rita romy rosa rosemarie ruth sabine sabrina samira sandra sara sarah selin selma
    silke silvia simone sina sofia sofie sonja sophia sophie stefanie steffi stella susanne svenja sylvia tamara tanja tatjana
    teresa thea theresa thi thuy tina trang ulla ulrike ursula uschi uta ute valentina valerie vanessa vera verena veronika viktoria
    vivien waltraud wiebke yasmin yuki yvonne zeynep zoe
    `),
]);

export const NGUOI_NAM = new Set([
    ...tach(`
    herr mann vater papa vati opa sohn bruder onkel cousin neffe enkel junge freund ehemann bräutigam kollege kunde gast zeuge
    experte nachbar chef arzt koch landwirt hausmeister azubi beamter angestellter
    `),
    ...tach(`
    abdul achim adam adrian ahmed albert alexander alfred ali amir andreas andré anton aref arne arthur axel bastian ben benedikt
    benjamin bernd bernhard björn boris bruno burak can carl carlos christian christoph clemens collin daniel david dennis detlef
    dieter dirk dmitri dominik edwin elias emil emre enrico eric erik ernst erwin fabian felix ferdinand finn florian frank franz
    frederik friedrich fritz georg gerald gerd gerhard gustav günter günther hakan hannes hans harald hartmut hasan heiko heiner
    heinrich heinz helmut hendrik henning henry herbert hermann holger horst hugo hussein ibrahim igor ismail ivan jakob jan jannik
    jens joachim jochen joel johann johannes jonas jonathan josef joseph julian justin jörg jürgen kai kamil karim karl karsten
    kemal kenan kevin khaled klaus kofi konrad kurt lars lasse leo leon leonard levin linus lorenz luca lucas ludwig luis lukas
    malte manfred manuel marc marcel marco marek mario marius mark marko markus marlon martin marvin mateus mats matthias max
    maximilian mehmet michael michel mika milan minh mohamed moritz murat mustafa nico niklas nikolas nils noah norbert olaf oliver
    omar oskar otto pablo pascal patrick paul pedro peter philipp pierre pietro rafael rainer ralf ravi reinhard rené richard robert
    robin rolf roman ronny rudolf rüdiger said salih sam sami samir samuel samy sascha sebastian selim simon stefan steffen stephan
    sven tarek thanh theo theodor thilo thomas thorsten till tim timo tobias tom toni tony torsten tuan udo ulf uli ulrich uwe
    valentin viktor vincent volker walter werner wilhelm willi wolf wolfgang yannick yasin yusuf
    `),
]);
